from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta, timezone
from passlib.context import CryptContext
from jose import JWTError, jwt
import socketio
import os
import logging
import uuid
from pathlib import Path
from dotenv import load_dotenv
import math

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# Socket.IO setup
sio = socketio.AsyncServer(
    async_mode="asgi",
    cors_allowed_origins="*",
    logger=True,
    engineio_logger=True
)

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Mount Socket.IO
socket_app = socketio.ASGIApp(sio, app)

# ============ MODELS ============
class UserRole(str):
    ADMIN = "admin"
    USER = "user"
    DELIVERYMAN = "deliveryman"

class DeliveryStatus(str):
    ASSIGNED = "assigned"
    IN_PROGRESS = "in_progress" 
    COMPLETED = "completed"
    CANCELED = "canceled"

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    phone: str
    role: str
    password_hash: str
    address: Optional[str] = None
    vehicle_type: Optional[str] = None
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    phone: str
    password: str
    role: str
    address: Optional[str] = None
    vehicle_type: Optional[str] = None

class UserLogin(BaseModel):
    email: str
    password: str

class Location(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    latitude: float
    longitude: float
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class LocationUpdate(BaseModel):
    latitude: float
    longitude: float

class Delivery(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    deliveryman_id: str
    status: str = DeliveryStatus.ASSIGNED
    assigned_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    completed_at: Optional[datetime] = None

class DeliveryCreate(BaseModel):
    user_id: str
    deliveryman_id: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user_data: Dict[str, Any]

# ============ UTILITY FUNCTIONS ============
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    user = await db.users.find_one({"id": user_id})
    if user is None:
        raise credentials_exception
    return User(**user)

def calculate_distance(lat1, lon1, lat2, lon2):
    """Calculate distance between two points in kilometers using Haversine formula"""
    R = 6371  # Earth's radius in kilometers
    
    lat1_rad = math.radians(lat1)
    lat2_rad = math.radians(lat2)
    delta_lat = math.radians(lat2 - lat1)
    delta_lon = math.radians(lon2 - lon1)
    
    a = math.sin(delta_lat/2)**2 + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(delta_lon/2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
    distance = R * c
    
    return distance

# ============ AUTHENTICATION ROUTES ============
@api_router.post("/register", response_model=Token)
async def register(user_data: UserCreate):
    # Check if user already exists
    existing_user = await db.users.find_one({"$or": [{"email": user_data.email}, {"phone": user_data.phone}]})
    if existing_user:
        raise HTTPException(status_code=400, detail="User with this email or phone already exists")
    
    # Create new user
    hashed_password = get_password_hash(user_data.password)
    user = User(
        name=user_data.name,
        email=user_data.email, 
        phone=user_data.phone,
        role=user_data.role,
        password_hash=hashed_password,
        address=user_data.address,
        vehicle_type=user_data.vehicle_type
    )
    
    await db.users.insert_one(user.dict())
    
    # Create access token
    access_token = create_access_token(data={"sub": user.id})
    
    user_dict = user.dict()
    user_dict.pop('password_hash', None)
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user_data": user_dict
    }

@api_router.post("/login", response_model=Token)
async def login(user_credentials: UserLogin):
    user = await db.users.find_one({"email": user_credentials.email}, {"_id": 0})
    if not user or not verify_password(user_credentials.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )
    
    access_token = create_access_token(data={"sub": user["id"]})
    
    user.pop('password_hash', None)
    
    return {
        "access_token": access_token,
        "token_type": "bearer", 
        "user_data": user
    }

@api_router.get("/me")
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    user_dict = current_user.dict()
    user_dict.pop('password_hash', None)
    return user_dict

# ============ USER MANAGEMENT ROUTES ============
@api_router.get("/users", response_model=List[Dict])
async def get_users(current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    users = await db.users.find({}, {"password_hash": 0, "_id": 0}).to_list(length=None)
    return users

@api_router.post("/users", response_model=Dict)
async def create_user(user_data: UserCreate, current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Check if user already exists
    existing_user = await db.users.find_one({"$or": [{"email": user_data.email}, {"phone": user_data.phone}]})
    if existing_user:
        raise HTTPException(status_code=400, detail="User with this email or phone already exists")
    
    # Create new user
    hashed_password = get_password_hash(user_data.password)
    user = User(
        name=user_data.name,
        email=user_data.email,
        phone=user_data.phone,
        role=user_data.role,
        password_hash=hashed_password,
        address=user_data.address,
        vehicle_type=user_data.vehicle_type
    )
    
    await db.users.insert_one(user.dict())
    
    user_dict = user.dict()
    user_dict.pop('password_hash', None)
    return user_dict

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    result = await db.users.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {"message": "User deleted successfully"}

# ============ DELIVERY ROUTES ============
@api_router.post("/deliveries", response_model=Dict)
async def create_delivery(delivery_data: DeliveryCreate, current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Check if deliveryman is available
    existing_delivery = await db.deliveries.find_one({
        "deliveryman_id": delivery_data.deliveryman_id,
        "status": {"$in": [DeliveryStatus.ASSIGNED, DeliveryStatus.IN_PROGRESS]}
    })
    if existing_delivery:
        raise HTTPException(status_code=400, detail="Deliveryman already has an active delivery")
    
    delivery = Delivery(
        user_id=delivery_data.user_id,
        deliveryman_id=delivery_data.deliveryman_id
    )
    
    await db.deliveries.insert_one(delivery.dict())
    return delivery.dict()

@api_router.get("/deliveries")
async def get_deliveries(current_user: User = Depends(get_current_user)):
    if current_user.role == UserRole.ADMIN:
        deliveries = await db.deliveries.find({}, {"_id": 0}).to_list(length=None)
    elif current_user.role == UserRole.USER:
        deliveries = await db.deliveries.find({"user_id": current_user.id}, {"_id": 0}).to_list(length=None)
    elif current_user.role == UserRole.DELIVERYMAN:
        deliveries = await db.deliveries.find({"deliveryman_id": current_user.id}, {"_id": 0}).to_list(length=None)
    else:
        deliveries = []
    
    return deliveries

@api_router.put("/deliveries/{delivery_id}/complete")
async def complete_delivery(delivery_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.DELIVERYMAN:
        raise HTTPException(status_code=403, detail="Deliveryman access required")
    
    delivery = await db.deliveries.find_one({"id": delivery_id, "deliveryman_id": current_user.id})
    if not delivery:
        raise HTTPException(status_code=404, detail="Delivery not found")
    
    # Update delivery status
    await db.deliveries.update_one(
        {"id": delivery_id},
        {"$set": {
            "status": DeliveryStatus.COMPLETED,
            "completed_at": datetime.now(timezone.utc)
        }}
    )
    
    # Remove user's location
    await db.locations.delete_many({"user_id": delivery["user_id"]})
    
    # Emit completion event
    await sio.emit('delivery_completed', {
        'delivery_id': delivery_id,
        'user_id': delivery['user_id']
    })
    
    return {"message": "Delivery completed successfully"}

# ============ LOCATION ROUTES ============
@api_router.post("/locations")
async def update_location(location_data: LocationUpdate, current_user: User = Depends(get_current_user)):
    location = Location(
        user_id=current_user.id,
        latitude=location_data.latitude,
        longitude=location_data.longitude
    )
    
    # Upsert location
    await db.locations.update_one(
        {"user_id": current_user.id},
        {"$set": location.dict()},
        upsert=True
    )
    
    # Emit location update via Socket.IO
    await sio.emit('location_update', {
        'user_id': current_user.id,
        'latitude': location_data.latitude,
        'longitude': location_data.longitude,
        'role': current_user.role
    })
    
    return {"message": "Location updated successfully"}

@api_router.get("/locations")
async def get_locations(current_user: User = Depends(get_current_user)):
    if current_user.role == UserRole.ADMIN:
        # Admin can see all locations
        locations = await db.locations.find({}, {"_id": 0}).to_list(length=None)
        return locations
    elif current_user.role == UserRole.USER:
        # User can see their assigned deliveryman's location
        active_delivery = await db.deliveries.find_one({
            "user_id": current_user.id,
            "status": {"$in": [DeliveryStatus.ASSIGNED, DeliveryStatus.IN_PROGRESS]}
        }, {"_id": 0})
        if active_delivery:
            location = await db.locations.find_one({"user_id": active_delivery["deliveryman_id"]}, {"_id": 0})
            return [location] if location else []
        return []
    elif current_user.role == UserRole.DELIVERYMAN:
        # Deliveryman can see their assigned user's location
        active_delivery = await db.deliveries.find_one({
            "deliveryman_id": current_user.id,
            "status": {"$in": [DeliveryStatus.ASSIGNED, DeliveryStatus.IN_PROGRESS]}
        }, {"_id": 0})
        if active_delivery:
            location = await db.locations.find_one({"user_id": active_delivery["user_id"]}, {"_id": 0})
            return [location] if location else []
        return []
    
    return []

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    total_users = await db.users.count_documents({"role": UserRole.USER})
    total_deliverymen = await db.users.count_documents({"role": UserRole.DELIVERYMAN})
    active_deliveries = await db.deliveries.count_documents({
        "status": {"$in": [DeliveryStatus.ASSIGNED, DeliveryStatus.IN_PROGRESS]}
    })
    completed_deliveries = await db.deliveries.count_documents({"status": DeliveryStatus.COMPLETED})
    
    return {
        "total_users": total_users,
        "total_deliverymen": total_deliverymen,
        "active_deliveries": active_deliveries,
        "completed_deliveries": completed_deliveries
    }

# ============ SOCKET.IO EVENTS ============
@sio.event
async def connect(sid, environ):
    print(f"Client {sid} connected")

@sio.event
async def disconnect(sid):
    print(f"Client {sid} disconnected")

@sio.event
async def join_room(sid, data):
    room = data.get('room')
    await sio.enter_room(sid, room)
    print(f"Client {sid} joined room {room}")

@sio.event
async def leave_room(sid, data):
    room = data.get('room')
    await sio.leave_room(sid, room)
    print(f"Client {sid} left room {room}")

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

# Replace the default app with socket_app
app = socket_app