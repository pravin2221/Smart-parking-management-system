from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import uuid

from ..db.db_connection import get_db
from ..models.sqlalchemy_models import ParkingAreaModel, BookingModel, UserModel, OwnerModel
from ..models.pydantic_schemas import ParkingAreaCreate, ParkingAreaProfile, BookingProfile, UpdateSlotsRequest
from ..services.parking_service import ParkingService
from ..core.security import get_current_admin

admin_router = APIRouter()

# --- ADMIN ROUTES ---
@admin_router.post("/parking/create", response_model=ParkingAreaProfile)
def create_parking_area_admin(area: ParkingAreaCreate, db: Session = Depends(get_db), current_admin: dict = Depends(get_current_admin)):
    # Admin can create parking area and assign to any owner
    if not area.owner_id:
        raise HTTPException(400, "owner_id is required for admin")
    
    # Check if owner exists
    owner = db.query(OwnerModel).filter(OwnerModel.owner_id == area.owner_id).first()
    if not owner:
        raise HTTPException(404, "Owner not found")
    
    db_area = ParkingAreaModel(**area.dict())
    db_area.area_id = str(uuid.uuid4())
    db.add(db_area)
    db.commit()
    db.refresh(db_area)
    
    # Auto-generate slots
    ParkingService.sync_slots(db, db_area.area_id, db_area.total_slots)
    
    return db_area

@admin_router.get("/parking/all", response_model=List[ParkingAreaProfile])
def get_all_parking_areas_admin(db: Session = Depends(get_db), current_admin: dict = Depends(get_current_admin)):
    return db.query(ParkingAreaModel).all()

@admin_router.get("/bookings/all", response_model=List[BookingProfile])
def get_all_bookings_admin(db: Session = Depends(get_db), current_admin: dict = Depends(get_current_admin)):
    return db.query(BookingModel).all()

@admin_router.put("/parking/{area_id}/update-slots")
def update_total_slots_admin(area_id: str, request: UpdateSlotsRequest, db: Session = Depends(get_db), current_admin: dict = Depends(get_current_admin)):
    db_area = db.query(ParkingAreaModel).filter(ParkingAreaModel.area_id == area_id).first()
    if not db_area:
        raise HTTPException(404, "Area not found")
    
    old_slots = db_area.total_slots
    db_area.total_slots = request.total_slots
    db.commit()
    
    # Sync slots
    ParkingService.sync_slots(db, area_id, request.total_slots)
    
    return {"message": f"Slots updated from {old_slots} to {request.total_slots}"}