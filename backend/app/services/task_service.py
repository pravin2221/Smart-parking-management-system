from apscheduler.schedulers.background import BackgroundScheduler
from sqlalchemy.orm import Session
from ..db.db_connection import SessionLocal
from ..models.sqlalchemy_models import SlotModel, SlotStatus, BookingModel, BookingStatus
import datetime
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def release_expired_reservations():
    db: Session = SessionLocal()
    try:
        now = datetime.datetime.utcnow()
        # 1. Find slots that are reserved and have expired
        expired_slots = db.query(SlotModel).filter(
            SlotModel.status == SlotStatus.reserved,
            SlotModel.block_expiry_time < now
        ).all()

        for slot in expired_slots:
            logger.info(f"Releasing expired slot: {slot.slot_number} in area {slot.area_id}")
            slot.status = SlotStatus.available
            slot.block_expiry_time = None
            
            # 2. Also update any 'blocked' (pending) bookings for this slot
            pending_bookings = db.query(BookingModel).filter(
                BookingModel.slot_id == slot.slot_id,
                BookingModel.booking_status == BookingStatus.blocked
            ).all()
            for booking in pending_bookings:
                booking.booking_status = BookingStatus.cancelled

        if expired_slots:
            db.commit()
    except Exception as e:
        logger.error(f"Error in background task: {e}")
        db.rollback()
    finally:
        db.close()

def start_scheduler():
    scheduler = BackgroundScheduler()
    # Run every minute
    scheduler.add_job(release_expired_reservations, 'interval', minutes=1)
    scheduler.start()
    logger.info("Background Scheduler Started (1-minute intervals)")
