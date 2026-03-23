from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import uuid
import datetime
from geopy.distance import geodesic

from ..db.db_connection import get_db
from ..models.sqlalchemy_models import ParkingAreaModel, SlotModel, BookingModel, LogModel, SlotStatus, BookingStatus, PaymentStatus, PaymentMethod
from ..models.pydantic_schemas import SlotProfile, BookingRequest, BookingProfile, EntryRequest, ExitRequest, PaymentUpdate
from ..services.parking_service import ParkingService

slot_router = APIRouter()
entry_exit_router = APIRouter()

# --- SLOT & BOOKING ROUTES ---
@slot_router.get("/area/{area_id}", response_model=List[SlotProfile])
def get_slots_in_area(area_id: uuid.UUID, db: Session = Depends(get_db)):
    return db.query(SlotModel).filter(SlotModel.area_id == area_id).all()

@slot_router.post("/block", response_model=BookingProfile)
def block_slot(request: BookingRequest, db: Session = Depends(get_db)):
    # 1. Geo-restriction Check (500m)
    slot = db.query(SlotModel).filter(SlotModel.slot_id == request.slot_id).first()
    if not slot: raise HTTPException(404, "Slot not found")
    
    area = slot.area
    user_coords = (request.user_lat, request.user_lng)
    area_coords = (area.area_latitude, area.area_longitude)
    distance = geodesic(user_coords, area_coords).meters
    
    if distance > 500:
        raise HTTPException(400, f"Out of range: {int(distance)}m. You must be within 500m to book.")

    # 2. Availability Check
    if slot.status != SlotStatus.available:
        raise HTTPException(400, "Slot not available")

    # 3. Block Slot (3 mins)
    slot.status = SlotStatus.blocked
    slot.block_expiry_time = datetime.datetime.utcnow() + datetime.timedelta(minutes=3)
    
    # 4. Create Booking
    booking = BookingModel(
        user_id=request.user_id,
        vehicle_id=request.vehicle_id,
        slot_id=request.slot_id,
        booking_status=BookingStatus.blocked
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return booking

# --- ENTRY & EXIT ROUTES ---
@entry_exit_router.post("/entry")
def record_entry(request: EntryRequest, db: Session = Depends(get_db)):
    booking = db.query(BookingModel).filter(BookingModel.booking_id == request.booking_id).first()
    if not booking: raise HTTPException(404, "Booking not found")
    
    # Update slot to occupied
    booking.slot.status = SlotStatus.occupied
    booking.booking_status = BookingStatus.confirmed
    
    # Create Log
    new_log = LogModel(booking_id=request.booking_id)
    db.add(new_log)
    db.commit()
    return {"message": "Entry recorded successfully"}

@entry_exit_router.post("/exit")
def record_exit(request: ExitRequest, db: Session = Depends(get_db)):
    log = db.query(LogModel).filter(LogModel.log_id == request.log_id).first()
    if not log: raise HTTPException(404, "Log not found")
    
    log.exit_time = datetime.datetime.utcnow()
    duration = (log.exit_time - log.entry_time).total_seconds() / 3600
    
    # Pricing logic (Simplified $5/hr)
    log.total_amount = max(5.0, round(duration * 5.0, 2))
    log.payment_method = request.payment_method
    
    if request.payment_method == PaymentMethod.fastag:
        log.payment_status = PaymentStatus.paid
        log.payment_time = datetime.datetime.utcnow()
    
    db.commit()
    return {"message": "Exit recorded", "total_amount": log.total_amount}

@entry_exit_router.patch("/manual-payment")
def update_payment_admin(request: PaymentUpdate, db: Session = Depends(get_db)):
    log = db.query(LogModel).filter(LogModel.log_id == request.log_id).first()
    if not log: raise HTTPException(404, "Log not found")
    
    log.payment_status = request.status
    if request.status == PaymentStatus.paid:
        log.payment_time = datetime.datetime.utcnow()
        # Release slot
        log.booking.slot.status = SlotStatus.available
    
    db.commit()
    return {"message": "Payment updated and slot released"}

# --- BOOKING MANAGEMENT ROUTES ---
@slot_router.get("/bookings/active/{user_id}", response_model=BookingProfile)
def get_active_booking(user_id: uuid.UUID, db: Session = Depends(get_db)):
    booking = db.query(BookingModel).filter(
        BookingModel.user_id == user_id,
        BookingModel.booking_status.in_([BookingStatus.blocked, BookingStatus.confirmed])
    ).options(db.joinedload(BookingModel.slot)).first()
    if not booking: raise HTTPException(404, "No active booking")
    return booking

@slot_router.get("/bookings/history/{user_id}", response_model=List[BookingProfile])
def get_booking_history(user_id: uuid.UUID, db: Session = Depends(get_db)):
    return db.query(BookingModel).filter(
        BookingModel.user_id == user_id,
        BookingModel.booking_status == BookingStatus.completed
    ).options(db.joinedload(BookingModel.slot)).order_by(BookingModel.booking_time.desc()).limit(10).all()
