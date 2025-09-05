#!/bin/bash

# Live Tracking System Setup Script
echo "🚀 Setting up Live Tracking System..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${BLUE}🔍 $1${NC}"
}

# Check if Python is installed
check_python() {
    if command -v python3 &> /dev/null; then
        print_status "Python 3 is installed"
        python3 --version
    else
        print_error "Python 3 is not installed. Please install Python 3.8 or higher."
        exit 1
    fi
}

# Check if Node.js is installed
check_node() {
    if command -v node &> /dev/null; then
        print_status "Node.js is installed"
        node --version
    else
        print_error "Node.js is not installed. Please install Node.js 16 or higher."
        exit 1
    fi
}

# Check if MongoDB is installed
check_mongodb() {
    if command -v mongod &> /dev/null; then
        print_status "MongoDB is installed"
    else
        print_warning "MongoDB is not installed locally. You can:"
        echo "  1. Install MongoDB locally"
        echo "  2. Use MongoDB Atlas (free cloud database)"
        echo "  3. Use Docker: docker run -d -p 27017:27017 mongo:6.0"
    fi
}

# Install backend dependencies
install_backend() {
    print_info "Installing backend dependencies..."
    cd backend
    
    # Create virtual environment if it doesn't exist
    if [ ! -d "venv" ]; then
        python3 -m venv venv
        print_status "Created Python virtual environment"
    fi
    
    # Activate virtual environment
    source venv/bin/activate || print_warning "Could not activate virtual environment"
    
    # Install dependencies
    pip install -r requirements.txt
    print_status "Backend dependencies installed"
    
    cd ..
}

# Install frontend dependencies
install_frontend() {
    print_info "Installing frontend dependencies..."
    cd frontend
    
    # Check if yarn is installed, otherwise use npm
    if command -v yarn &> /dev/null; then
        yarn install
        print_status "Frontend dependencies installed with Yarn"
    else
        npm install
        print_status "Frontend dependencies installed with npm"
    fi
    
    cd ..
}

# Create environment files
create_env_files() {
    print_info "Creating environment files..."
    
    # Backend .env file
    if [ ! -f "backend/.env" ]; then
        cat > backend/.env << EOF
MONGO_URL="mongodb://localhost:27017"
DB_NAME="live_tracking_system"
CORS_ORIGINS="*"
JWT_SECRET_KEY="change-this-secret-key-in-production-$(date +%s)"
EOF
        print_status "Created backend/.env file"
    else
        print_warning "backend/.env already exists"
    fi
    
    # Frontend .env file
    if [ ! -f "frontend/.env" ]; then
        cat > frontend/.env << EOF
REACT_APP_BACKEND_URL=http://localhost:8001
EOF
        print_status "Created frontend/.env file"
    else
        print_warning "frontend/.env already exists"
    fi
}

# Create demo data script
create_demo_data() {
    print_info "Creating demo data script..."
    
    cat > create_demo_accounts.py << 'EOF'
import asyncio
import sys
import os
sys.path.append('backend')

from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
from dotenv import load_dotenv

# Load environment
load_dotenv('backend/.env')
pwd_context = CryptContext(schemes=['bcrypt'], deprecated='auto')

async def create_demo_accounts():
    client = AsyncIOMotorClient(os.environ.get('MONGO_URL', 'mongodb://localhost:27017'))
    db = client[os.environ.get('DB_NAME', 'live_tracking_system')]
    
    demo_accounts = [
        {
            'id': 'admin-demo-001',
            'name': 'Demo Admin',
            'email': 'admin@demo.com',
            'phone': '555-0100',
            'role': 'admin',
            'password_hash': pwd_context.hash('password'),
            'is_active': True
        },
        {
            'id': 'user-demo-001',
            'name': 'Demo User',
            'email': 'user@demo.com',
            'phone': '555-0200',
            'role': 'user',
            'password_hash': pwd_context.hash('password'),
            'address': '123 Main Street, Demo City',
            'is_active': True
        },
        {
            'id': 'delivery-demo-001',
            'name': 'Demo Deliveryman',
            'email': 'delivery@demo.com', 
            'phone': '555-0300',
            'role': 'deliveryman',
            'password_hash': pwd_context.hash('password'),
            'vehicle_type': 'motorcycle',
            'is_active': True
        }
    ]
    
    for account in demo_accounts:
        existing = await db.users.find_one({'email': account['email']})
        if not existing:
            await db.users.insert_one(account)
            print(f'✅ Created demo account: {account["email"]}')
        else:
            print(f'⚠️  Demo account already exists: {account["email"]}')
    
    client.close()
    print('\n🎉 Demo accounts ready! Use password "password" for all accounts.')

if __name__ == "__main__":
    asyncio.run(create_demo_accounts())
EOF
    
    print_status "Created demo data script"
}

# Main setup function
main() {
    echo "🚀 Live Tracking System Setup"
    echo "=============================="
    
    # Check prerequisites
    check_python
    check_node
    check_mongodb
    
    echo ""
    
    # Install dependencies
    install_backend
    install_frontend
    
    # Create configuration files
    create_env_files
    create_demo_data
    
    echo ""
    print_status "Setup completed successfully!"
    echo ""
    echo "🎯 Next steps:"
    echo "1. Start MongoDB (if using local installation)"
    echo "2. Create demo accounts: python3 create_demo_accounts.py"
    echo "3. Start backend: cd backend && source venv/bin/activate && uvicorn server:app --host 0.0.0.0 --port 8001 --reload"
    echo "4. Start frontend: cd frontend && yarn start"
    echo "5. Visit: http://localhost:3000"
    echo ""
    echo "📚 For deployment options, see DEPLOYMENT.md and HOSTING_OPTIONS.md"
    echo ""
    print_status "Happy tracking! 🚚"
}

# Run main function
main