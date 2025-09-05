import requests

API_BASE = "https://delivetrack.preview.emergentagent.com/api"

def create_demo_delivery():
    """Create a delivery between demo accounts"""
    
    print("🚀 Creating delivery between demo accounts...")
    
    # Login as admin
    admin_login = {"email": "admin@demo.com", "password": "password"}
    
    try:
        response = requests.post(f"{API_BASE}/login", json=admin_login)
        if response.status_code == 200:
            admin_token = response.json()['access_token']
            print("✅ Admin login successful")
            
            headers = {'Authorization': f'Bearer {admin_token}'}
            
            # Create delivery between demo accounts
            delivery_data = {
                "user_id": "230a068a-5f97-4bd0-adb8-ab56388609e9",  # Demo User
                "deliveryman_id": "198f33df-d47b-4b89-8aa8-d89192f35e23"  # Demo Deliveryman
            }
            
            delivery_response = requests.post(f"{API_BASE}/deliveries", json=delivery_data, headers=headers)
            if delivery_response.status_code == 200:
                delivery = delivery_response.json()
                print(f"✅ Demo delivery created successfully!")
                print(f"   Delivery ID: {delivery['id']}")
                print(f"   User ID: {delivery['user_id']}")
                print(f"   Deliveryman ID: {delivery['deliveryman_id']}")
                print(f"   Status: {delivery['status']}")
            else:
                print(f"❌ Failed to create delivery: {delivery_response.status_code}")
                print(f"   Error: {delivery_response.text}")
        
    except Exception as e:
        print(f"❌ Error: {str(e)}")

if __name__ == "__main__":
    create_demo_delivery()