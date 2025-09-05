import requests
import json

API_BASE = "https://delivetrack.preview.emergentagent.com/api"

def debug_deliveries():
    """Debug delivery assignments and user IDs"""
    
    print("🔍 Debugging Delivery Assignments...")
    
    # First, login as admin to get token
    admin_login = {
        "email": "admin@demo.com",
        "password": "password"
    }
    
    try:
        response = requests.post(f"{API_BASE}/login", json=admin_login)
        if response.status_code == 200:
            admin_token = response.json()['access_token']
            print("✅ Admin login successful")
            
            headers = {'Authorization': f'Bearer {admin_token}'}
            
            # Get all users
            users_response = requests.get(f"{API_BASE}/users", headers=headers)
            if users_response.status_code == 200:
                users = users_response.json()
                print(f"\n👥 Found {len(users)} users:")
                for user in users:
                    print(f"  - {user['name']} ({user['email']}) - Role: {user['role']} - ID: {user['id']}")
            
            # Get all deliveries
            deliveries_response = requests.get(f"{API_BASE}/deliveries", headers=headers)
            if deliveries_response.status_code == 200:
                deliveries = deliveries_response.json()
                print(f"\n📦 Found {len(deliveries)} deliveries:")
                for delivery in deliveries:
                    print(f"  - ID: {delivery['id']}")
                    print(f"    User ID: {delivery['user_id']}")
                    print(f"    Deliveryman ID: {delivery['deliveryman_id']}")
                    print(f"    Status: {delivery['status']}")
                    print(f"    Assigned: {delivery['assigned_at']}")
                    print()
            
            # Now check what each demo user sees
            print("\n🔍 Checking what demo users see...")
            
            # Check demo user
            user_login = {"email": "user@demo.com", "password": "password"}
            user_response = requests.post(f"{API_BASE}/login", json=user_login)
            if user_response.status_code == 200:
                user_token = user_response.json()['access_token']
                user_data = user_response.json()['user_data']
                print(f"✅ Demo User ID: {user_data['id']}")
                
                user_headers = {'Authorization': f'Bearer {user_token}'}
                user_deliveries = requests.get(f"{API_BASE}/deliveries", headers=user_headers)
                if user_deliveries.status_code == 200:
                    user_dels = user_deliveries.json()
                    print(f"   User sees {len(user_dels)} deliveries")
            
            # Check demo deliveryman
            delivery_login = {"email": "delivery@demo.com", "password": "password"}
            delivery_response = requests.post(f"{API_BASE}/login", json=delivery_login)
            if delivery_response.status_code == 200:
                delivery_token = delivery_response.json()['access_token']
                delivery_data = delivery_response.json()['user_data']
                print(f"✅ Demo Deliveryman ID: {delivery_data['id']}")
                
                delivery_headers = {'Authorization': f'Bearer {delivery_token}'}
                delivery_deliveries = requests.get(f"{API_BASE}/deliveries", headers=delivery_headers)
                if delivery_deliveries.status_code == 200:
                    delivery_dels = delivery_deliveries.json()
                    print(f"   Deliveryman sees {len(delivery_dels)} deliveries")
        
    except Exception as e:
        print(f"❌ Error: {str(e)}")

if __name__ == "__main__":
    debug_deliveries()