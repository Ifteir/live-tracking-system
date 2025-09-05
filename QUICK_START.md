# ⚡ Quick Start Guide

Get your Live Tracking System running in **5 minutes**!

## 🎯 Super Quick Setup

### Option 1: Automated Setup (Recommended)
```bash
# 1. Download and extract the project
# 2. Run the setup script
chmod +x setup.sh
./setup.sh

# 3. Create demo accounts
python3 create_demo_accounts.py

# 4. Start the system
# Terminal 1 (Backend):
cd backend && source venv/bin/activate && uvicorn server:app --host 0.0.0.0 --port 8001 --reload

# Terminal 2 (Frontend):
cd frontend && yarn start
```

### Option 2: Manual Setup
```bash
# Backend setup
cd backend
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt

# Create backend/.env
echo 'MONGO_URL="mongodb://localhost:27017"' > .env
echo 'DB_NAME="live_tracking_system"' >> .env
echo 'JWT_SECRET_KEY="your-secret-key"' >> .env

# Frontend setup
cd ../frontend
yarn install

# Create frontend/.env
echo 'REACT_APP_BACKEND_URL=http://localhost:8001' > .env
```

## 🗄️ Database Options

### Option A: Local MongoDB
```bash
# Install MongoDB locally
# macOS: brew install mongodb/brew/mongodb-community
# Ubuntu: sudo apt install mongodb
# Windows: Download from mongodb.com

# Start MongoDB
mongod
```

### Option B: MongoDB Atlas (Free Cloud)
```bash
# 1. Go to mongodb.com/atlas
# 2. Create free cluster
# 3. Get connection string
# 4. Update backend/.env:
MONGO_URL="mongodb+srv://username:password@cluster.mongodb.net/"
```

### Option C: Docker MongoDB
```bash
docker run -d -p 27017:27017 --name live-tracking-mongo mongo:6.0
```

## 🚀 Start the Application

```bash
# Start backend (Terminal 1)
cd backend
source venv/bin/activate
uvicorn server:app --host 0.0.0.0 --port 8001 --reload

# Start frontend (Terminal 2)
cd frontend
yarn start

# Visit: http://localhost:3000
```

## 👥 Demo Accounts

Login with these accounts:

- **Admin**: admin@demo.com / password
- **User**: user@demo.com / password
- **Deliveryman**: delivery@demo.com / password

## 🧪 Test the System

1. **Login as Admin** (admin@demo.com)
   - View dashboard with stats
   - Create new users and deliverymen
   - Assign deliveries

2. **Login as User** (user@demo.com)
   - See "No Active Delivery" message
   - Wait for admin to assign delivery
   - Track deliveryman in real-time

3. **Login as Deliveryman** (delivery@demo.com)
   - See "No Active Delivery" message
   - Wait for admin to assign delivery
   - Navigate to customer location

## 🐳 Docker Setup (Alternative)

```bash
# Start all services with Docker
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## 🌐 Deploy to Internet (FREE)

### Fastest: One-Click Deploy

1. **Frontend on Vercel**:
   - Push to GitHub
   - Connect to [vercel.com](https://vercel.com)
   - Auto-deploy ✅

2. **Backend on Railway**:
   - Connect GitHub to [railway.app](https://railway.app)
   - Add MongoDB plugin
   - Deploy automatically ✅

### Total time: **5 minutes** ⚡

## 🔧 Common Issues & Solutions

### ❌ "Module not found" errors
```bash
# Backend
cd backend && pip install -r requirements.txt

# Frontend  
cd frontend && yarn install
```

### ❌ "CORS error"
```bash
# Update backend/.env
CORS_ORIGINS="http://localhost:3000,https://yourdomain.com"
```

### ❌ "MongoDB connection failed"
```bash
# Check if MongoDB is running
mongod

# Or use Docker
docker run -d -p 27017:27017 mongo:6.0
```

### ❌ "Port already in use"
```bash
# Kill processes on ports
lsof -ti:8001 | xargs kill -9  # Backend
lsof -ti:3000 | xargs kill -9  # Frontend
```

## 📱 Mobile Testing

The app is mobile-responsive. Test on your phone:

1. Find your computer's IP: `ipconfig` or `ifconfig`
2. Update frontend/.env: `REACT_APP_BACKEND_URL=http://YOUR_IP:8001`
3. Visit: `http://YOUR_IP:3000` on your phone

## 🎯 What's Next?

- ✅ **Working**: Authentication, real-time tracking, role-based dashboards
- 🔜 **Add**: Push notifications, route optimization, payment integration
- 🚀 **Deploy**: See HOSTING_OPTIONS.md for free deployment options

## 📞 Need Help?

- 📖 **Full Documentation**: README.md
- 🌐 **Deployment Guide**: DEPLOYMENT.md
- 🆓 **Free Hosting**: HOSTING_OPTIONS.md
- 🐛 **Issues**: Create GitHub issue
- 💬 **Chat**: Join our Discord

---

**🎉 You now have a production-ready Live Tracking System!**

**Built with ❤️ for the delivery revolution** 🚚