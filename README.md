# 🚀 Live Tracking System

A comprehensive real-time delivery tracking system with Admin, User, and Deliveryman roles. Built with React, FastAPI, MongoDB, and Socket.IO for live location tracking.

![Live Tracking System](https://img.shields.io/badge/Status-Production%20Ready-brightgreen)
![React](https://img.shields.io/badge/React-18+-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-green)
![MongoDB](https://img.shields.io/badge/MongoDB-4.5+-success)
![Socket.IO](https://img.shields.io/badge/Socket.IO-Real--time-orange)

## 🌟 Features

### 🔑 Authentication & Security
- JWT-based authentication with role-based access control
- Secure password hashing with bcrypt
- Three user roles: Admin, User, Deliveryman

### 👤 Admin Dashboard
- Live statistics and analytics
- Real-time map with all deliveryman locations
- User management (add/remove users and deliverymen)
- Delivery assignment system
- Export delivery logs (CSV/PDF ready)

### 👥 User Dashboard
- Real-time tracking of assigned deliveryman
- Interactive map with distance calculations
- GPS location sharing
- "Mark as Received" delivery completion
- Color-coded distance indicators (Green ≤1km, Red >1km)

### 🚴 Deliveryman Dashboard
- Navigation to customer locations
- Real-time GPS tracking and sharing
- Delivery completion system
- Performance statistics
- Vehicle information management

### 📡 Real-Time Features
- Live location updates via Socket.IO
- Real-time map marker updates
- Instant delivery status notifications
- Automatic location cleanup

## 🛠️ Tech Stack

- **Frontend**: React 18, Tailwind CSS, Leaflet.js, Socket.IO Client
- **Backend**: FastAPI, Python-SocketIO, Motor (MongoDB), JWT
- **Database**: MongoDB
- **Maps**: OpenStreetMap (No API keys required)
- **Real-time**: Socket.IO WebSocket

## 🚀 Quick Start

### Prerequisites
- Python 3.8+
- Node.js 16+
- MongoDB
- Yarn (recommended) or npm

### 1. Clone the Repository
```bash
git clone <your-repo-url>
cd live-tracking-system
```

### 2. Backend Setup
```bash
cd backend
pip install -r requirements.txt

# Create .env file
echo 'MONGO_URL="mongodb://localhost:27017"' > .env
echo 'DB_NAME="live_tracking_system"' >> .env
echo 'CORS_ORIGINS="*"' >> .env
echo 'JWT_SECRET_KEY="your-secret-key-change-in-production"' >> .env

# Start backend
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

### 3. Frontend Setup
```bash
cd frontend
yarn install

# Create .env file
echo 'REACT_APP_BACKEND_URL=http://localhost:8001' > .env

# Start frontend
yarn start
```

### 4. Access the Application
- Frontend: http://localhost:3000
- Backend API: http://localhost:8001/docs

## 👥 Demo Accounts

Use these accounts to test the system:

- **Admin**: admin@demo.com / password
- **User**: user@demo.com / password  
- **Deliveryman**: delivery@demo.com / password

## 🌐 Free Hosting Options

### Option 1: Vercel + Railway (Recommended)
**Cost**: Free forever
**Best for**: Production deployments

#### Frontend (Vercel)
1. Push code to GitHub
2. Connect GitHub to Vercel
3. Deploy frontend automatically
4. Update `REACT_APP_BACKEND_URL` in Vercel environment variables

#### Backend (Railway)
1. Connect GitHub to Railway
2. Deploy backend service
3. Add MongoDB service
4. Configure environment variables

### Option 2: Netlify + Render
**Cost**: Free with limitations
**Best for**: Small projects

#### Frontend (Netlify)
```bash
cd frontend
yarn build
# Drag & drop build folder to Netlify
```

#### Backend (Render)
1. Connect GitHub to Render
2. Deploy as Web Service
3. Add MongoDB Atlas (free tier)

### Option 3: Heroku (Full Stack)
**Cost**: Free tier available
**Best for**: Rapid deployment

```bash
# Install Heroku CLI
npm install -g heroku

# Deploy
heroku create your-app-name
git push heroku main
```

### Option 4: Firebase + Google Cloud
**Cost**: Free tier generous
**Best for**: Google ecosystem

#### Frontend (Firebase Hosting)
```bash
npm install -g firebase-tools
firebase init hosting
firebase deploy
```

#### Backend (Google Cloud Run)
```bash
gcloud run deploy --source .
```

## 🐳 Docker Deployment

### Using Docker Compose
```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Individual Docker Images
```bash
# Build backend
cd backend
docker build -t live-tracking-backend .
docker run -p 8001:8001 live-tracking-backend

# Build frontend
cd frontend
docker build -t live-tracking-frontend .
docker run -p 3000:3000 live-tracking-frontend
```

## 📱 Mobile Optimization

The system is fully responsive and works on mobile devices. For native mobile apps, consider:

- **React Native**: Reuse React components
- **PWA**: Already configured for offline support
- **Cordova/PhoneGap**: Wrap web app in native container

## 🔧 Configuration

### Environment Variables

#### Backend (.env)
```env
MONGO_URL=mongodb://localhost:27017
DB_NAME=live_tracking_system
CORS_ORIGINS=*
JWT_SECRET_KEY=your-secret-key-change-in-production
```

#### Frontend (.env)
```env
REACT_APP_BACKEND_URL=http://localhost:8001
```

### Database Configuration
The system automatically creates necessary collections:
- `users` - User accounts and profiles
- `deliveries` - Delivery assignments and status
- `locations` - Real-time location data

## 🔒 Security Features

- Password hashing with bcrypt
- JWT token authentication
- Role-based access control
- CORS protection
- Input validation and sanitization
- SQL injection prevention (NoSQL)

## 📊 Monitoring & Analytics

### Built-in Analytics
- Delivery completion rates
- User activity tracking
- Performance metrics
- Real-time system stats

### Third-party Integration Ready
- Google Analytics
- Mixpanel
- Sentry error tracking
- LogRocket session replay

## 🧪 Testing

### Run Tests
```bash
# Backend tests
cd backend
pytest

# Frontend tests
cd frontend
yarn test

# E2E tests
yarn test:e2e
```

### API Testing
Use the included `backend_test.py` for comprehensive API testing:
```bash
python backend_test.py
```

## 🚀 Production Deployment Checklist

- [ ] Update JWT secret key
- [ ] Configure production database
- [ ] Set up SSL certificates
- [ ] Configure CORS origins
- [ ] Set up monitoring and logging
- [ ] Configure backup strategy
- [ ] Set up CI/CD pipeline
- [ ] Performance optimization
- [ ] Security audit
- [ ] Load testing

## 📖 API Documentation

Visit `/docs` endpoint for interactive Swagger documentation:
- Development: http://localhost:8001/docs
- Production: https://your-domain.com/docs

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

- Documentation: Check this README
- Issues: Create GitHub issue
- Discussions: GitHub Discussions
- Email: your-email@domain.com

## 🎯 Roadmap

### Version 2.0
- [ ] Mobile native apps
- [ ] Push notifications
- [ ] Advanced analytics
- [ ] Multi-language support
- [ ] Delivery route optimization
- [ ] Customer ratings system
- [ ] Payment integration
- [ ] Driver verification system

---

**Made with ❤️ for delivery tracking solutions**