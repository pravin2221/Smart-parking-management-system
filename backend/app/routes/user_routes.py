from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
import uuid
import datetime

from sqlalchemy.exc import IntegrityError
import traceback

from ..db.db_connection import get_db
from ..models.sqlalchemy_models import UserModel, VehicleModel
from ..models.pydantic_schemas import UserCreate, UserProfile, VehicleCreate, VehicleProfile, LoginRequest, ParkingAreaProfile

user_router = APIRouter()

# --- USER ROUTES ---
@user_router.post("/register", response_model=UserProfile)
def register_user(user: UserCreate, db: Session = Depends(get_db)):
    try:
        # Prepare User Data
        user_data = user.dict()
        db_user = UserModel(**user_data)
        db_user.user_id = str(uuid.uuid4())  # Explicitly set UUID
        db.add(db_user)
        db.commit()
        db.refresh(db_user)
        return db_user
    except IntegrityError as e:
        db.rollback()
        error_msg = str(e.orig) if hasattr(e, "orig") else str(e)
        if "unique" in error_msg.lower() or "already exists" in error_msg.lower():
            if "email" in error_msg.lower():
                raise HTTPException(400, "Email already registered")
        raise HTTPException(400, f"Registration failed: {error_msg}")
    except Exception as e:
        db.rollback()
        traceback.print_exc()
        raise HTTPException(500, f"Internal Server Error: {str(e)}")

@user_router.post("/login")
def login_user(request: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(UserModel).filter(UserModel.email == request.email).first()
    if not user or user.password != request.password:
        raise HTTPException(401, "Invalid credentials")
    
    # Return profile and role for frontend
    return {"user_id": user.user_id, "role": "user", "name": f"{user.first_name} {user.last_name}"}

@user_router.get("/profile/{user_id}", response_model=UserProfile)
def get_user_profile(user_id: uuid.UUID, db: Session = Depends(get_db)):
    user = db.query(UserModel).filter(UserModel.user_id == user_id).first()
    if not user: raise HTTPException(404, "User not found")
    return user

# --- VEHICLE ROUTES ---
@user_router.post("/vehicle/add", response_model=VehicleProfile)
def add_vehicle(vehicle: VehicleCreate, db: Session = Depends(get_db)):
    db_vehicle = VehicleModel(**vehicle.dict())
    db_vehicle.vehicle_id = str(uuid.uuid4())  # Explicitly set UUID
    db.add(db_vehicle)
    db.commit()
    db.refresh(db_vehicle)
    return db_vehicle

@user_router.get("/parking/nearby", response_model=List[ParkingAreaProfile])
def get_nearby_parking_areas(db: Session = Depends(get_db)):
    # For now, return all, later add location filter
    return db.query(ParkingAreaModel).all()