import uuid
import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import text

from sqlalchemy.exc import IntegrityError
import traceback

from ..db.db_connection import get_db
from ..models.sqlalchemy_models import UserModel, VehicleModel, ParkingAreaModel, SlotModel, SlotStatus, BookingModel, BookingStatus
from ..models.pydantic_schemas import UserCreate, UserProfile, VehicleCreate, VehicleProfile, LoginRequest, ParkingAreaProfile, BookingRequest, BookingProfile
from ..core.security import get_password_hash, verify_password, create_access_token, get_current_user, get_current_active_user
from ..core.geo_utils import haversine

user_router = APIRouter()

# --- USER ROUTES ---
@user_router.post("/register", response_model=UserProfile)
def register_user(user: UserCreate, db: Session = Depends(get_db)):
    try:
        # Prepare User Data
        user_data = user.dict()
        user_data["password"] = get_password_hash(user_data["password"])
        db_user = UserModel(**user_data)
        db_user.user_id = uuid.uuid4() # Explicitly set UUID object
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
    if not user or not verify_password(request.password, user.password):
        raise HTTPException(401, "Invalid credentials")
    
    access_token = create_access_token(data={"sub": str(user.user_id), "role": "user"})
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user_id": user.user_id, 
        "role": "user", 
        "name": f"{user.first_name} {user.last_name}"
    }

@user_router.get("/profile/{user_id}", response_model=UserProfile)
def get_user_profile(user_id: uuid.UUID, db: Session = Depends(get_db), current_user: dict = Depends(get_current_active_user)):
    user = db.query(UserModel).filter(UserModel.user_id == user_id).first()
    if not user: raise HTTPException(404, "User not found")
    return user

# --- VEHICLE ROUTES ---
@user_router.post("/vehicle/add", response_model=VehicleProfile)
def add_vehicle(vehicle: VehicleCreate, db: Session = Depends(get_db), current_user: dict = Depends(get_current_active_user)):
    vehicle_data = vehicle.dict()
    if not vehicle_data.get("fastag_id"):
        vehicle_data["fastag_id"] = None
    
    db_vehicle = VehicleModel(**vehicle_data)
    db_vehicle.vehicle_id = uuid.uuid4() # Explicitly set UUID object
    db_vehicle.user_id = current_user["user"].user_id
    
    try:
        db.add(db_vehicle)
        db.commit()
        db.refresh(db_vehicle)
        return db_vehicle
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail="Vehicle number or Fastag already exists")

@user_router.get("/parking/nearby", response_model=List[ParkingAreaProfile])
def get_nearby_parking_areas(db: Session = Depends(get_db)):
    """Returns only parking areas that are currently online."""
    return db.query(ParkingAreaModel).filter(ParkingAreaModel.is_online == True).all()
@user_router.get("/vehicles/mine", response_model=List[VehicleProfile])
def get_my_vehicles(db: Session = Depends(get_db), current_user: dict = Depends(get_current_active_user)):
    """A secure, token-only endpoint for the current user's vehicles."""
    user = current_user["user"]
    search_id = user.user_id
    
    # 1. Primary: Standard SQLAlchemy filter (Fastest)
    vehicles = db.query(VehicleModel).filter(VehicleModel.user_id == search_id).all()
    
    # 2. Deep-Scan Fallback: Explicit text-casting for robustness across architectural transitions
    if not vehicles:
        vehicles = db.query(VehicleModel).filter(text("user_id::text = :uid")).params(uid=str(search_id)).all()
    
    return vehicles

@user_router.get("/vehicles/user/{user_id}", response_model=List[VehicleProfile])
def get_user_vehicles(user_id: uuid.UUID, db: Session = Depends(get_db), current_user: dict = Depends(get_current_active_user)):
    # Direct database query with deep-scan fallback
    vehicles = db.query(VehicleModel).filter(VehicleModel.user_id == user_id).all()
    if not vehicles:
        vehicles = db.query(VehicleModel).filter(text("user_id::text = :uid")).params(uid=str(user_id)).all()
    return vehicles

@user_router.post("/parking/book")
def book_slot(req: BookingRequest, db: Session = Depends(get_db)):
    try:
        # 1. Check if slot is available
        slot = db.query(SlotModel).filter(SlotModel.slot_id == req.slot_id).first()
        if not slot:
            raise HTTPException(status_code=404, detail="Slot not found")
        if slot.status != SlotStatus.available:
            raise HTTPException(status_code=400, detail="Slot not available or offline")
            
        # 2. Geo-Validation (Check if user is within range)
        area = db.query(ParkingAreaModel).filter(ParkingAreaModel.area_id == str(slot.area_id)).first()
        if not area:
            raise HTTPException(status_code=404, detail="Parking area record missing for this slot")
            
        distance = haversine(req.user_lat, req.user_lng, area.area_latitude, area.area_longitude)
        
        # FOR TESTING: We allow up to 1km. 
        if distance > 1000:
            raise HTTPException(status_code=400, detail=f"Too far from parking area ({int(distance)}m). You must be within 1km.")

        # 3. Mark slot reserved for 3 minutes
        slot.status = SlotStatus.reserved
        slot.block_expiry_time = datetime.datetime.utcnow() + datetime.timedelta(minutes=3)
        
        # 4. Create Booking
        db_booking = BookingModel(
            user_id=req.user_id,
            vehicle_id=req.vehicle_id,
            slot_id=req.slot_id,
            booking_status=BookingStatus.blocked
        )
        db.add(db_booking)
        db.commit()
        db.refresh(db_booking)
        
        return {
            "booking_id": db_booking.booking_id,
            "booking_status": "reserved",
            "slot_id": str(req.slot_id),
            "slot": {
                "slot_number": slot.slot_number,
                "block_expiry_time": slot.block_expiry_time.isoformat() + "Z"
            }
        }
    except HTTPException as he:
        raise he
    except Exception as e:
        db.rollback()
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Booking failed: {str(e)}")

@user_router.get("/bookings/active/{user_id}", response_model=Optional[BookingProfile])
def get_active_booking(user_id: uuid.UUID, db: Session = Depends(get_db)):
    return db.query(BookingModel).filter(
        BookingModel.user_id == user_id,
        BookingModel.booking_status.in_([BookingStatus.blocked, BookingStatus.confirmed])
    ).first()

@user_router.get("/bookings/history/{user_id}", response_model=List[BookingProfile])
def get_booking_history(user_id: uuid.UUID, db: Session = Depends(get_db)):
    return db.query(BookingModel).filter(BookingModel.user_id == user_id).all()

@user_router.post("/parking/checkin/{booking_id}")
def request_checkin(booking_id: str, db: Session = Depends(get_db)):
    booking = db.query(BookingModel).filter(BookingModel.booking_id == booking_id).first()
    if not booking: raise HTTPException(status_code=404, detail="Booking not found")
    
    booking.booking_status = BookingStatus.awaiting_checkin
    db.commit()
    return {"message": "Check-in request sent to owner"}

@user_router.post("/parking/checkout/{booking_id}")
def initiate_checkout(booking_id: str, db: Session = Depends(get_db)):
    booking = db.query(BookingModel).filter(BookingModel.booking_id == booking_id).first()
    if not booking: raise HTTPException(status_code=404, detail="Booking not found")
    
    if not booking.checkin_time:
        raise HTTPException(status_code=400, detail="Vehicle not checked in yet")

    now = datetime.datetime.utcnow()
    duration_delta = now - booking.checkin_time
    total_minutes = int(duration_delta.total_seconds() / 60)
    
    area = booking.slot.area
    
    # Simple Billing Logic:
    # 1. First Hour Base
    # 2. Each additional minute over the first 60 mins is a fine, 
    #    UNLESS it is within the Grace Time.
    
    base_price = area.price_per_hour
    fine = 0.0
    
    if total_minutes > 60:
        overstay_mins = total_minutes - 60
        if overstay_mins > area.grace_time:
            fine = overstay_mins * area.fine_per_min
            
    booking.checkout_time = now
    booking.total_amount = base_price + fine
    booking.fine_amount = fine
    booking.booking_status = BookingStatus.completed # Or payment_pending if we want owner to confirm
    
    # Release the slot immediately for this prototype, or wait for payment
    booking.slot.status = SlotStatus.available
    
    db.commit()
    return {
        "status": "success",
        "total_minutes": total_minutes,
        "base_price": base_price,
        "fine_amount": fine,
        "total_to_pay": booking.total_amount
    }
