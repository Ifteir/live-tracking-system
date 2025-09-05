import requests
import sys

API_BASE = "https://delivetrack.preview.emergentagent.com/api"

def create_demo_accounts():
    """Create the demo accounts shown on the login page"""
    
    demo_accounts = [
        {
            "name": "Demo Admin",
            "email": "admin@demo.com",
            "phone": "555-0001",
            "password": "password",
            "role": "admin"
        },
        {
            "name": "Demo User",
            "email": "user@demo.com", 
            "phone": "555-0002",
            "password": "password",
            "role": "user",
            "address": "123 Demo Street"
        },
        {
            "name": "Demo Deliveryman",
            "email": "delivery@demo.com",
            "phone": "555-0003", 
            "password": "password",
            "role": "deliveryman",
            "vehicle_type": "motorcycle"
        }
    ]
    
    print("🚀 Creating demo accounts...")
    
    for account in demo_accounts:
        try:
            response = requests.post(f"{API_BASE}/register", json=account)
            if response.status_code == 200:
                print(f"✅ Created {account['role']}: {account['email']}")
            else:
                print(f"❌ Failed to create {account['email']}: {response.status_code}")
                if response.status_code == 400:
                    print(f"   (Account may already exist)")
        except Exception as e:
            print(f"❌ Error creating {account['email']}: {str(e)}")
    
    print("✅ Demo account creation completed")

if __name__ == "__main__":
    create_demo_accounts()