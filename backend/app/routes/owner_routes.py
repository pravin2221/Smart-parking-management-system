from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
import uuid
import datetime

from sqlalchemy.exc import IntegrityError
import traceback

from ..db.db_connection import get_db
from ..models.sqlalchemy_models import OwnerModel, ParkingAreaModel
from ..models.pydantic_schemas import OwnerCreate, OwnerProfile, ParkingAreaCreate, ParkingAreaProfile, LoginRequest, UpdateSlotsRequest
from ..services.parking_service import ParkingService

owner_router = APIRouter()

# --- OWNER ROUTES ---
@owner_router.post("/register", response_model=OwnerProfile)
def register_owner(owner: OwnerCreate, db: Session = Depends(get_db)):
    try:
        # Prepare Owner Data (exclude parking area fields)
        owner_data = owner.dict(exclude={"area_name", "area_latitude", "area_longitude", "parking_type", "total_slots"})
        db_owner = OwnerModel(**owner_data)
        db_owner.owner_id = str(uuid.uuid4())  # Explicitly set UUID
        db.add(db_owner)
        db.flush()  # Flush to get owner_id

        # Create Parking Area
        db_area = ParkingAreaModel(
            area_name=owner.area_name,
            area_latitude=owner.area_latitude,
            area_longitude=owner.area_longitude,
            parking_type=owner.parking_type,
            total_slots=owner.total_slots,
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
    if not owner or owner.password != request.password:
        raise HTTPException(401, "Invalid credentials")
    
    # Return profile and role for frontend
    return {"owner_id": owner.owner_id, "role": "owner", "name": f"{owner.first_name} {owner.last_name}"}

@owner_router.get("/profile/{owner_id}", response_model=OwnerProfile)
def get_owner_profile(owner_id: uuid.UUID, db: Session = Depends(get_db)):
    owner = db.query(OwnerModel).filter(OwnerModel.owner_id == owner_id).first()
    if not owner: raise HTTPException(404, "Owner not found")
    return owner

# --- PARKING AREA ROUTES ---
@owner_router.post("/parking/create", response_model=ParkingAreaProfile)
def create_parking_area(area: ParkingAreaCreate, db: Session = Depends(get_db)):
    db_area = ParkingAreaModel(**area.dict())
    db.add(db_area)
    db.commit()
    db.refresh(db_area)
    # Auto-generate slots
    ParkingService.sync_slots(db, db_area.area_id, db_area.total_slots)
    return db_area

@owner_router.put("/parking/{area_id}/update-slots")
def update_total_slots_owner(area_id: str, request: UpdateSlotsRequest, db: Session = Depends(get_db)):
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