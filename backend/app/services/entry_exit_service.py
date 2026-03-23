from sqlalchemy.orm import Session
from app.models.sqlalchemy_models import SlotModel, BookingModel, LogModel, SlotStatus, PaymentStatus, PaymentMethod, VehicleModel
from datetime import datetime
import uuid

HOURLY_RATE = 50.0  # Base rate
PENALTY_RATE = 100.0 # Per hour penalty for exceeding 2 hours (logic can be customized)

def record_entry(db: Session, booking_id: uuid.UUID):
    booking = db.query(BookingModel).filter(BookingModel.booking_id == booking_id).first()
    if not booking:
        return {"error": "Booking not found"}
    
    # Update Slot status
    slot = db.query(SlotModel).filter(SlotModel.slot_id == booking.slot_id).first()
    slot.status = SlotStatus.occupied
    
    # Create Log
    log = LogModel(
        booking_id=booking_id,
        entry_time=datetime.utcnow(),
        payment_status=PaymentStatus.pending
    )
    db.add(log)
    db.commit()
    return {"message": "Entry recorded, slot occupied", "log_id": log.log_id}

def record_exit(db: Session, log_id: uuid.UUID):
    log = db.query(LogModel).filter(LogModel.log_id == log_id).first()
    if not log:
        return {"error": "Log not found"}
    
    exit_time = datetime.utcnow()
    duration = (exit_time - log.entry_time).total_seconds() / 3600 # Duration in hours
    
    # Calculate amount
    total_amount = round(duration * HOURLY_RATE, 2)
    penalty = 0
    if duration > 2: # Example: more than 2 hours is penalty
        penalty = round((duration - 2) * PENALTY_RATE, 2)
    
    log.exit_time = exit_time
    log.total_amount = total_amount
    log.penalty_amount = penalty
    
    # Check for Fastag_id on vehicle
    booking = db.query(BookingModel).filter(BookingModel.booking_id == log.booking_id).first()
    vehicle = db.query(VehicleModel).filter(VehicleModel.vehicle_id == booking.vehicle_id).first()
    
    if vehicle and vehicle.fastag_id:
        log.payment_status = PaymentStatus.paid
        log.payment_method = PaymentMethod.fastag
        log.payment_time = datetime.utcnow()
        # Release slot automatically if Fastag
        slot = db.query(SlotModel).filter(SlotModel.slot_id == booking.slot_id).first()
        slot.status = SlotStatus.available
        return {"message": "Exit processed with Fastag", "total": total_amount + penalty, "status": "paid"}
    else:
        return {"message": "Exit processed, pending cash payment", "total": total_amount + penalty, "status": "pending"}

def update_payment(db: Session, log_id: uuid.UUID):
    log = db.query(LogModel).filter(LogModel.log_id == log_id).first()
    if not log:
        return {"error": "Log not found"}
    
    log.payment_status = PaymentStatus.paid
    log.payment_method = PaymentMethod.cash
    log.payment_time = datetime.utcnow()
    
    # Release Slot
    booking = db.query(BookingModel).filter(BookingModel.booking_id == log.booking_id).first()
    slot = db.query(SlotModel).filter(SlotModel.slot_id == booking.slot_id).first()
    slot.status = SlotStatus.available
    
    db.commit()
    return {"message": "Payment received, slot released"}
