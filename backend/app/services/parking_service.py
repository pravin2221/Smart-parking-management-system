from sqlalchemy.orm import Session
from ..models.sqlalchemy_models import ParkingAreaModel, SlotModel, SlotStatus
import uuid

class ParkingService:
    @staticmethod
    def sync_slots(db: Session, area_id: uuid.UUID, total_slots: int):
        existing_slots = db.query(SlotModel).filter(SlotModel.area_id == area_id).order_by(SlotModel.slot_number).all()
        current_count = len(existing_slots)

        if total_slots > current_count:
            # Add slots
            for i in range(current_count + 1, total_slots + 1):
                new_slot = SlotModel(
                    slot_id=str(uuid.uuid4()),  # Explicitly set UUID
                    area_id=area_id,
                    slot_number=f"A{i}",
                    status=SlotStatus.available
                )
                db.add(new_slot)
        elif total_slots < current_count:
            # Remove only available slots from the end
            slots_to_remove = []
            for slot in reversed(existing_slots):
                if slot.status == SlotStatus.available:
                    slots_to_remove.append(slot)
                if current_count - len(slots_to_remove) == total_slots:
                    break
            
            for slot in slots_to_remove:
                db.delete(slot)
        
        # Removed db.commit() to let caller handle transaction
