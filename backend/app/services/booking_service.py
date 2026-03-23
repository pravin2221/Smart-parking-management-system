from sqlalchemy.orm import Session
from app.models.sqlalchemy_models import SlotModel, BookingModel, SlotStatus, BookingStatus, UserModel, ParkingAreaModel
from datetime import datetime, timedelta
from geopy.distance import geodesic
import uuid

def block_slot(db: Session, user_id: uuid.UUID, slot_id: uuid.UUID):
    # Get user and parking area to check distance
    user = db.query(UserModel).filter(UserModel.user_id == user_id).first()
    slot = db.query(SlotModel).filter(SlotModel.slot_id == slot_id).first()
    
    if not slot or slot.status != SlotStatus.available:
        return {"error": "Slot unavailable"}
    
    parking_area = db.query(ParkingAreaModel).filter(ParkingAreaModel.area_id == slot.area_id).first()
    
    # Check geo-restriction (500m)
    user_loc = (user.latitude, user.longitude)
    parking_loc = (parking_area.area_latitude, parking_area.area_longitude)
    distance = geodesic(user_loc, parking_loc).meters
    
    if distance > 500:
        return {"error": f"You must be within 500m to block a slot. Current distance: {int(distance)}m"}
    
    # Update Slot
    slot.status = SlotStatus.blocked
    slot.block_expiry_time = datetime.utcnow() + timedelta(minutes=3)
    
    # Create Booking
    booking = BookingModel(
        user_id=user_id,
        slot_id=slot_id,
        booking_status=BookingStatus.blocked
    )
    db.add(booking)
    db.commit()
    return {"message": "Slot blocked for 3 minutes", "booking_id": booking.booking_id}

def confirm_booking(db: Session, booking_id: uuid.UUID):
    booking = db.query(BookingModel).filter(BookingModel.booking_id == booking_id).first()
    if not booking:
        return {"error": "Booking not found"}
    
    booking.booking_status = BookingStatus.confirmed
    db.commit()
    return {"message": "Booking confirmed"}

def auto_release_slots():
    # This runs in background
    from app.db.db_connection import SessionLocal
    db = SessionLocal()
    try:
        now = datetime.utcnow()
        expired_slots = db.query(SlotModel).filter(
            SlotModel.status == SlotStatus.blocked,
            SlotModel.block_expiry_time < now
        ).all()
        
        for slot in expired_slots:
            slot.status = SlotStatus.available
            # Cancel associated blocked bookings
            booking = db.query(BookingModel).filter(
                BookingModel.slot_id == slot.slot_id,
                BookingModel.booking_status == BookingStatus.blocked
            ).first()
            if booking:
                booking.booking_status = BookingStatus.cancelled
        db.commit()
    finally:
        db.close()
