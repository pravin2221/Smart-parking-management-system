from sqlalchemy import Column, String, Integer, Float, ForeignKey, DateTime, Enum, Boolean, Table, text
from sqlalchemy.orm import relationship, declarative_base
import enum
import uuid
import datetime
from sqlalchemy.dialects.postgresql import UUID

Base = declarative_base()

class ParkingType(str, enum.Enum):
    normal_land = "normal_land"
    multi_level = "multi_level"

class SlotStatus(str, enum.Enum):
    available = "available"
    reserved = "reserved"
    occupied = "occupied"
    payment_pending = "payment_pending"
    offline = "offline"

class BookingStatus(str, enum.Enum):
    blocked = "blocked"
    awaiting_checkin = "awaiting_checkin"
    confirmed = "confirmed"
    cancelled = "cancelled"
    completed = "completed"

class PaymentStatus(str, enum.Enum):
    pending = "pending"
    paid = "paid"

class PaymentMethod(str, enum.Enum):
    cash = "cash"
    fastag = "fastag"

class UserModel(Base):
    __tablename__ = "users"
    user_id = Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False)
    phone_number = Column(String, nullable=False)
    password = Column(String, nullable=False)
    latitude = Column(Float)
    longitude = Column(Float)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    vehicles = relationship("VehicleModel", back_populates="owner")

class OwnerModel(Base):
    __tablename__ = "owners"
    owner_id = Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False)
    phone_number = Column(String, nullable=False)
    password = Column(String, nullable=False)
    latitude = Column(Float)
    longitude = Column(Float)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    parking_areas = relationship("ParkingAreaModel", back_populates="owner")

class VehicleModel(Base):
    __tablename__ = "vehicle"
    vehicle_id = Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(UUID(as_uuid=False), ForeignKey("users.user_id", ondelete="CASCADE"))
    vehicle_number = Column(String, unique=True, nullable=False)
    vehicle_type = Column(String, nullable=False)
    fastag_id = Column(String, unique=True)

    owner = relationship("UserModel", back_populates="vehicles")

class ParkingAreaModel(Base):
    __tablename__ = "parking_area"
    area_id = Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    area_name = Column(String, nullable=False)
    address = Column(String, nullable=False, default="Not Provided")
    area_latitude = Column(Float, nullable=False)
    area_longitude = Column(Float, nullable=False)
    parking_type = Column(Enum(ParkingType), nullable=False)
    total_slots = Column(Integer, default=0)
    price_per_hour = Column(Float, nullable=False, default=50.0)
    fine_per_min = Column(Float, nullable=False, default=2.0)
    grace_time = Column(Integer, nullable=False, default=10)
    is_online = Column(Boolean, default=True)
    owner_id = Column(UUID(as_uuid=False), ForeignKey("owners.owner_id", ondelete="SET NULL"))

    owner = relationship("OwnerModel", back_populates="parking_areas")
    slots = relationship("SlotModel", back_populates="area", cascade="all, delete-orphan")

class SlotModel(Base):
    __tablename__ = "slot"
    slot_id = Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    area_id = Column(UUID(as_uuid=False), ForeignKey("parking_area.area_id", ondelete="CASCADE"))
    slot_number = Column(String, nullable=False)
    vehicle_type = Column(String, default="car")
    status = Column(Enum(SlotStatus), default=SlotStatus.available)
    block_expiry_time = Column(DateTime)

    area = relationship("ParkingAreaModel", back_populates="slots")
    bookings = relationship("BookingModel", back_populates="slot")

class BookingModel(Base):
    __tablename__ = "booking"
    booking_id = Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(UUID(as_uuid=False), ForeignKey("users.user_id"))
    vehicle_id = Column(UUID(as_uuid=False), ForeignKey("vehicle.vehicle_id"))
    slot_id = Column(UUID(as_uuid=False), ForeignKey("slot.slot_id"))
    booking_time = Column(DateTime, default=datetime.datetime.utcnow)
    checkin_time = Column(DateTime)
    checkout_time = Column(DateTime)
    total_amount = Column(Float, default=0.0)
    fine_amount = Column(Float, default=0.0)
    booking_status = Column(Enum(BookingStatus), default=BookingStatus.blocked)

    slot = relationship("SlotModel", back_populates="bookings")
    logs = relationship("LogModel", back_populates="booking")
    vehicle = relationship("VehicleModel")
    user = relationship("UserModel")

class LogModel(Base):
    __tablename__ = "entry_exit_log"
    log_id = Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    booking_id = Column(UUID(as_uuid=False), ForeignKey("booking.booking_id"))
    entry_time = Column(DateTime, default=datetime.datetime.utcnow)
    exit_time = Column(DateTime)
    total_amount = Column(Float, default=0.0)
    penalty_amount = Column(Float, default=0.0)
    payment_status = Column(Enum(PaymentStatus), default=PaymentStatus.pending)
    payment_method = Column(Enum(PaymentMethod))
    payment_time = Column(DateTime)

    booking = relationship("BookingModel", back_populates="logs")
