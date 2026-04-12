from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
import uuid
import datetime

from sqlalchemy.exc import IntegrityError
import traceback

from ..db.db_connection import get_db
from ..models.sqlalchemy_models import OwnerModel, ParkingAreaModel, BookingModel, BookingStatus, SlotStatus
from ..models.pydantic_schemas import OwnerCreate, OwnerProfile, ParkingAreaCreate, ParkingAreaProfile, LoginRequest, UpdateSlotsRequest, BookingProfile
from ..services.parking_service import ParkingService
from ..core.security import get_password_hash, verify_password, create_access_token, get_current_user, get_current_active_owner

owner_router = APIRouter()

# --- OWNER ROUTES ---
@owner_router.post("/register", response_model=OwnerProfile)
def register_owner(owner: OwnerCreate, db: Session = Depends(get_db)):
    try:
        # Prepare Owner Data (exclude parking area fields)
        owner_data = owner.dict(exclude={"area_name", "address", "area_latitude", "area_longitude", "parking_type", "total_slots", "price_per_hour", "fine_per_min", "grace_time"})
        owner_data["password"] = get_password_hash(owner_data["password"])
        db_owner = OwnerModel(**owner_data)
        db_owner.owner_id = str(uuid.uuid4())  # Explicitly set UUID
        db.add(db_owner)
        db.flush()  # Flush to get owner_id

        # Create Parking Area
        db_area = ParkingAreaModel(
            area_name=owner.area_name,
            address=owner.address,
            area_latitude=owner.area_latitude,
            area_longitude=owner.area_longitude,
            parking_type=owner.parking_type,
            total_slots=owner.total_slots,
            price_per_hour=owner.price_per_hour,
            fine_per_min=owner.fine_per_min,
            grace_time=owner.grace_time,
            owner_id=db_owner.owner_id
        )
        db_area.area_id = str(uuid.uuid4())  # Explicitly set UUID
        db.add(db_area)
        db.flush()
        
        # Auto-generate slots
        ParkingService.sync_slots(db, db_area.area_id, db_area.total_slots)
        
        db.commit()
        db.refresh(db_owner)
        return db_owner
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

@owner_router.post("/login")
def login_owner(request: LoginRequest, db: Session = Depends(get_db)):
    owner = db.query(OwnerModel).filter(OwnerModel.email == request.email).first()
    if not owner or not verify_password(request.password, owner.password):
        raise HTTPException(401, "Invalid credentials")
    
    access_token = create_access_token(data={"sub": str(owner.owner_id), "role": "owner"})
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "owner_id": owner.owner_id, 
        "role": "owner", 
        "name": f"{owner.first_name} {owner.last_name}"
    }

@owner_router.get("/profile/{owner_id}", response_model=OwnerProfile)
def get_owner_profile(owner_id: str, db: Session = Depends(get_db), current_user: dict = Depends(get_current_active_owner)):
    owner = db.query(OwnerModel).filter(OwnerModel.owner_id == owner_id).first()
    if not owner: raise HTTPException(404, "Owner not found")
    return owner

# --- PARKING AREA ROUTES ---
@owner_router.post("/parking/create", response_model=ParkingAreaProfile)
def create_parking_area(area: ParkingAreaCreate, db: Session = Depends(get_db), current_user: dict = Depends(get_current_active_owner)):
    try:
        owner_id = current_user["user"].owner_id
        # Ensure owner_id is set from the authenticated user, not the request body
        area_data = area.dict()
        area_data["owner_id"] = owner_id
        
        # Check if is_online column exists in DB by catching potential errors
        db_area = ParkingAreaModel(**area_data)
        db_area.area_id = str(uuid.uuid4())
        db.add(db_area)
        db.commit()
        db.refresh(db_area)
        
        # Auto-generate slots
        ParkingService.sync_slots(db, db_area.area_id, db_area.total_slots)
        return db_area
    except Exception as e:
        db.rollback()
        print(f"Registration Error Traceback: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Registration failed. Error: {str(e)}")

@owner_router.put("/parking/{area_id}/update-slots")
def update_total_slots_owner(area_id: str, request: UpdateSlotsRequest, db: Session = Depends(get_db), current_user: dict = Depends(get_current_active_owner)):
    # For now, assume owner can update their areas
    db_area = db.query(ParkingAreaModel).filter(ParkingAreaModel.area_id == area_id).first()
    if not db_area:
        raise HTTPException(404, "Area not found")
    
    old_slots = db_area.total_slots
    db_area.total_slots = request.total_slots
    db.commit()
    
    # Sync slots
    ParkingService.sync_slots(db, area_id, request.total_slots)
    
    return {"message": f"Slots updated from {old_slots} to {request.total_slots}"}

@owner_router.get("/parking/all", response_model=List[ParkingAreaProfile])
def get_owner_parking_areas(db: Session = Depends(get_db), current_user: dict = Depends(get_current_active_owner)):
    try:
        owner_id = current_user["user"].owner_id
        areas = db.query(ParkingAreaModel).filter(ParkingAreaModel.owner_id == owner_id).all()
        return areas
    except Exception as e:
        print(f"Fetch Error: {str(e)}")
        # If the column is_online is missing, this will fail. 
        # We return a 412 Precondition Failed to indicate schema mismatch
        if "is_online" in str(e):
            raise HTTPException(status_code=412, detail="Database schema out of sync. Please run the SQL command provided to add 'is_online' column.")
        raise HTTPException(status_code=500, detail=str(e))

@owner_router.put("/parking/{area_id}/toggle-status")
def toggle_parking_status(area_id: str, db: Session = Depends(get_db), current_user: dict = Depends(get_current_active_owner)):
    owner_id = current_user["user"].owner_id
    db_area = db.query(ParkingAreaModel).filter(ParkingAreaModel.area_id == area_id, ParkingAreaModel.owner_id == owner_id).first()
    if not db_area:
        raise HTTPException(404, "Area not found or unauthorized")
    
    db_area.is_online = not db_area.is_online
    db.commit()
    db.refresh(db_area)
    return {"status": "success", "is_online": db_area.is_online, "message": f"Area is now {'online' if db_area.is_online else 'offline'}"}

@owner_router.get("/parking/requests", response_model=List[BookingProfile])
def get_pending_requests(db: Session = Depends(get_db), current_user: dict = Depends(get_current_active_owner)):
    from ..models.sqlalchemy_models import SlotModel
    owner_id = current_user["user"].owner_id
    
    # Fetch both reservations (blocked) and check-in requests (awaiting_checkin)
    requests = db.query(BookingModel).join(SlotModel).join(ParkingAreaModel). \
        filter(ParkingAreaModel.owner_id == owner_id, 
               BookingModel.booking_status.in_([BookingStatus.blocked, BookingStatus.awaiting_checkin])).all()
               
    # Convert ORM objects to enriched profiles manually to ensure flattening works
    return [BookingProfile.from_orm(req) if hasattr(BookingProfile, 'from_orm') else req for req in requests]

@owner_router.post("/parking/confirm-checkin/{booking_id}")
def confirm_checkin(booking_id: str, db: Session = Depends(get_db)):
    booking = db.query(BookingModel).filter(BookingModel.booking_id == booking_id).first()
    if not booking: raise HTTPException(404, "Booking not found")
    
    booking.booking_status = BookingStatus.confirmed
    booking.checkin_time = datetime.datetime.utcnow()
    booking.slot.status = SlotStatus.occupied
    db.commit()
    return {"message": "Check-in confirmed"}

@owner_router.post("/parking/confirm-checkout/{booking_id}")
def confirm_checkout(booking_id: str, db: Session = Depends(get_db)):
    booking = db.query(BookingModel).filter(BookingModel.booking_id == booking_id).first()
    if not booking: raise HTTPException(404, "Booking not found")
    
    booking.booking_status = BookingStatus.completed
    booking.checkout_time = datetime.datetime.utcnow()
    booking.slot.status = SlotStatus.available
    db.commit()
    return {"message": "Checkout completed, slot released"}

@owner_router.post("/parking/deny-checkin/{booking_id}")
def deny_checkin(booking_id: str, db: Session = Depends(get_db)):
    booking = db.query(BookingModel).filter(BookingModel.booking_id == booking_id).first()
    if not booking: raise HTTPException(404, "Booking not found")
    
    booking.booking_status = BookingStatus.cancelled
    booking.slot.status = SlotStatus.available
    booking.slot.block_expiry_time = None
    db.commit()
    return {"message": "Check-in denied and slot released"}