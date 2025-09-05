import requests
import sys
import json
from datetime import datetime

class LiveTrackingAPITester:
    def __init__(self, base_url="https://delivetrack.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.admin_token = None
        self.user_token = None
        self.deliveryman_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_users = []
        self.created_deliveries = []

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json()
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error details: {error_detail}")
                except:
                    print(f"   Response text: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_register_admin(self):
        """Test admin registration"""
        admin_data = {
            "name": "Test Admin",
            "email": f"admin_{datetime.now().strftime('%H%M%S')}@test.com",
            "phone": f"555000{datetime.now().strftime('%H%M%S')}",
            "password": "AdminPass123!",
            "role": "admin"
        }
        
        success, response = self.run_test(
            "Admin Registration",
            "POST",
            "register",
            200,
            data=admin_data
        )
        
        if success and 'access_token' in response:
            self.admin_token = response['access_token']
            print(f"   Admin token obtained: {self.admin_token[:20]}...")
            return True, response['user_data']
        return False, {}

    def test_register_user(self):
        """Test user registration"""
        user_data = {
            "name": "Test User",
            "email": f"user_{datetime.now().strftime('%H%M%S')}@test.com",
            "phone": f"555001{datetime.now().strftime('%H%M%S')}",
            "password": "UserPass123!",
            "role": "user",
            "address": "123 Test Street"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "register",
            200,
            data=user_data
        )
        
        if success and 'access_token' in response:
            self.user_token = response['access_token']
            print(f"   User token obtained: {self.user_token[:20]}...")
            return True, response['user_data']
        return False, {}

    def test_register_deliveryman(self):
        """Test deliveryman registration"""
        deliveryman_data = {
            "name": "Test Deliveryman",
            "email": f"delivery_{datetime.now().strftime('%H%M%S')}@test.com",
            "phone": f"555002{datetime.now().strftime('%H%M%S')}",
            "password": "DeliveryPass123!",
            "role": "deliveryman",
            "vehicle_type": "motorcycle"
        }
        
        success, response = self.run_test(
            "Deliveryman Registration",
            "POST",
            "register",
            200,
            data=deliveryman_data
        )
        
        if success and 'access_token' in response:
            self.deliveryman_token = response['access_token']
            print(f"   Deliveryman token obtained: {self.deliveryman_token[:20]}...")
            return True, response['user_data']
        return False, {}

    def test_login(self, email, password, expected_role):
        """Test login functionality"""
        login_data = {
            "email": email,
            "password": password
        }
        
        success, response = self.run_test(
            f"Login as {expected_role}",
            "POST",
            "login",
            200,
            data=login_data
        )
        
        if success and response.get('user_data', {}).get('role') == expected_role:
            print(f"   Successfully logged in as {expected_role}")
            return True, response
        return False, {}

    def test_get_current_user(self, token, expected_role):
        """Test getting current user info"""
        success, response = self.run_test(
            f"Get Current User ({expected_role})",
            "GET",
            "me",
            200,
            token=token
        )
        
        if success and response.get('role') == expected_role:
            print(f"   Current user role verified: {expected_role}")
            return True, response
        return False, {}

    def test_admin_get_users(self):
        """Test admin getting all users"""
        success, response = self.run_test(
            "Admin Get All Users",
            "GET",
            "users",
            200,
            token=self.admin_token
        )
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} users")
            return True, response
        return False, {}

    def test_admin_create_user(self):
        """Test admin creating a new user"""
        new_user_data = {
            "name": "Admin Created User",
            "email": f"admin_created_{datetime.now().strftime('%H%M%S')}@test.com",
            "phone": f"555003{datetime.now().strftime('%H%M%S')}",
            "password": "CreatedPass123!",
            "role": "user",
            "address": "456 Admin Street"
        }
        
        success, response = self.run_test(
            "Admin Create User",
            "POST",
            "users",
            200,
            data=new_user_data,
            token=self.admin_token
        )
        
        if success and 'id' in response:
            self.created_users.append(response['id'])
            print(f"   Created user with ID: {response['id']}")
            return True, response
        return False, {}

    def test_admin_create_deliveryman(self):
        """Test admin creating a new deliveryman"""
        new_deliveryman_data = {
            "name": "Admin Created Deliveryman",
            "email": f"admin_delivery_{datetime.now().strftime('%H%M%S')}@test.com",
            "phone": f"555004{datetime.now().strftime('%H%M%S')}",
            "password": "CreatedDeliveryPass123!",
            "role": "deliveryman",
            "vehicle_type": "bicycle"
        }
        
        success, response = self.run_test(
            "Admin Create Deliveryman",
            "POST",
            "users",
            200,
            data=new_deliveryman_data,
            token=self.admin_token
        )
        
        if success and 'id' in response:
            self.created_users.append(response['id'])
            print(f"   Created deliveryman with ID: {response['id']}")
            return True, response
        return False, {}

    def test_create_delivery(self, user_id, deliveryman_id):
        """Test creating a delivery assignment"""
        delivery_data = {
            "user_id": user_id,
            "deliveryman_id": deliveryman_id
        }
        
        success, response = self.run_test(
            "Create Delivery Assignment",
            "POST",
            "deliveries",
            200,
            data=delivery_data,
            token=self.admin_token
        )
        
        if success and 'id' in response:
            self.created_deliveries.append(response['id'])
            print(f"   Created delivery with ID: {response['id']}")
            return True, response
        return False, {}

    def test_get_deliveries(self, token, role):
        """Test getting deliveries for different roles"""
        success, response = self.run_test(
            f"Get Deliveries ({role})",
            "GET",
            "deliveries",
            200,
            token=token
        )
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} deliveries for {role}")
            return True, response
        return False, {}

    def test_update_location(self, token, role):
        """Test updating location"""
        location_data = {
            "latitude": 40.7128 + (hash(role) % 100) / 10000,  # Slight variation per role
            "longitude": -74.0060 + (hash(role) % 100) / 10000
        }
        
        success, response = self.run_test(
            f"Update Location ({role})",
            "POST",
            "locations",
            200,
            data=location_data,
            token=token
        )
        
        if success:
            print(f"   Location updated for {role}")
            return True, response
        return False, {}

    def test_get_locations(self, token, role):
        """Test getting locations for different roles"""
        success, response = self.run_test(
            f"Get Locations ({role})",
            "GET",
            "locations",
            200,
            token=token
        )
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} locations for {role}")
            return True, response
        return False, {}

    def test_dashboard_stats(self):
        """Test admin dashboard stats"""
        success, response = self.run_test(
            "Admin Dashboard Stats",
            "GET",
            "dashboard/stats",
            200,
            token=self.admin_token
        )
        
        if success and all(key in response for key in ['total_users', 'total_deliverymen', 'active_deliveries', 'completed_deliveries']):
            print(f"   Stats: Users={response['total_users']}, Deliverymen={response['total_deliverymen']}, Active={response['active_deliveries']}, Completed={response['completed_deliveries']}")
            return True, response
        return False, {}

    def test_complete_delivery(self, delivery_id):
        """Test completing a delivery"""
        success, response = self.run_test(
            "Complete Delivery",
            "PUT",
            f"deliveries/{delivery_id}/complete",
            200,
            token=self.deliveryman_token
        )
        
        if success:
            print(f"   Delivery {delivery_id} completed")
            return True, response
        return False, {}

    def test_unauthorized_access(self):
        """Test unauthorized access scenarios"""
        print(f"\n🔒 Testing Unauthorized Access Scenarios...")
        
        # Test accessing admin endpoints without token
        success, _ = self.run_test(
            "Access Users Without Token",
            "GET",
            "users",
            401
        )
        
        # Test accessing admin endpoints with user token
        success2, _ = self.run_test(
            "Access Users With User Token",
            "GET",
            "users",
            403,
            token=self.user_token
        )
        
        return success and success2

def main():
    print("🚀 Starting Live Tracking System API Tests")
    print("=" * 50)
    
    tester = LiveTrackingAPITester()
    
    # Test user registration and authentication
    print("\n📝 TESTING USER REGISTRATION & AUTHENTICATION")
    admin_success, admin_data = tester.test_register_admin()
    user_success, user_data = tester.test_register_user()
    deliveryman_success, deliveryman_data = tester.test_register_deliveryman()
    
    if not all([admin_success, user_success, deliveryman_success]):
        print("❌ Registration tests failed, stopping")
        return 1
    
    # Test login functionality
    print("\n🔐 TESTING LOGIN FUNCTIONALITY")
    tester.test_login(admin_data['email'], "AdminPass123!", "admin")
    tester.test_login(user_data['email'], "UserPass123!", "user")
    tester.test_login(deliveryman_data['email'], "DeliveryPass123!", "deliveryman")
    
    # Test current user endpoints
    print("\n👤 TESTING CURRENT USER INFO")
    tester.test_get_current_user(tester.admin_token, "admin")
    tester.test_get_current_user(tester.user_token, "user")
    tester.test_get_current_user(tester.deliveryman_token, "deliveryman")
    
    # Test admin functionality
    print("\n👑 TESTING ADMIN FUNCTIONALITY")
    tester.test_admin_get_users()
    created_user_success, created_user = tester.test_admin_create_user()
    created_deliveryman_success, created_deliveryman = tester.test_admin_create_deliveryman()
    
    # Test delivery management
    print("\n📦 TESTING DELIVERY MANAGEMENT")
    if created_user_success and created_deliveryman_success:
        delivery_success, delivery = tester.test_create_delivery(
            created_user['id'], 
            created_deliveryman['id']
        )
        
        if delivery_success:
            # Test getting deliveries for all roles
            tester.test_get_deliveries(tester.admin_token, "admin")
            tester.test_get_deliveries(tester.user_token, "user")
            tester.test_get_deliveries(tester.deliveryman_token, "deliveryman")
    
    # Test location functionality
    print("\n📍 TESTING LOCATION FUNCTIONALITY")
    tester.test_update_location(tester.admin_token, "admin")
    tester.test_update_location(tester.user_token, "user")
    tester.test_update_location(tester.deliveryman_token, "deliveryman")
    
    tester.test_get_locations(tester.admin_token, "admin")
    tester.test_get_locations(tester.user_token, "user")
    tester.test_get_locations(tester.deliveryman_token, "deliveryman")
    
    # Test dashboard stats
    print("\n📊 TESTING DASHBOARD STATS")
    tester.test_dashboard_stats()
    
    # Test delivery completion
    print("\n✅ TESTING DELIVERY COMPLETION")
    if tester.created_deliveries:
        tester.test_complete_delivery(tester.created_deliveries[0])
    
    # Test unauthorized access
    print("\n🚫 TESTING SECURITY")
    tester.test_unauthorized_access()
    
    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 FINAL RESULTS: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"❌ {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())