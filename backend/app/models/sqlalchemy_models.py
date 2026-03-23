from sqlalchemy import Column, String, Integer, Float, ForeignKey, DateTime, Enum, Boolean, Table, text
from sqlalchemy.orm import relationship, declarative_base
import enum
import uuid
import datetime

Base = declarative_base()

class ParkingType(str, enum.Enum):
    normal_land = "normal_land"
    multi_level = "multi_level"

class SlotStatus(str, enum.Enum):
    available = "available"
    blocked = "blocked"
    occupied = "occupied"

class BookingStatus(str, enum.Enum):
    blocked = "blocked"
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
    __tablename__ = "Users"
    user_id = Column(String, primary_key=True)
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
    __tablename__ = "Owners"
    owner_id = Column(String, primary_key=True)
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
    __tablename__ = "Vehicle"
    vehicle_id = Column(String, primary_key=True)
    user_id = Column(String, ForeignKey("Users.user_id", ondelete="CASCADE"))
    vehicle_number = Column(String, unique=True, nullable=False)
    vehicle_type = Column(String, nullable=False)
    fastag_id = Column(String, unique=True)

    owner = relationship("UserModel", back_populates="vehicles")

class ParkingAreaModel(Base):
    __tablename__ = "Parking_Area"
    area_id = Column(String, primary_key=True)
    area_name = Column(String, nullable=False)
    area_latitude = Column(Float, nullable=False)
    area_longitude = Column(Float, nullable=False)
    parking_type = Column(Enum(ParkingType), nullable=False)
    total_slots = Column(Integer, default=0)
    owner_id = Column(String, ForeignKey("Owners.owner_id", ondelete="SET NULL"))

    owner = relationship("OwnerModel", back_populates="parking_areas")
    slots = relationship("SlotModel", back_populates="area", cascade="all, delete-orphan")

class SlotModel(Base):
    __tablename__ = "Slot"
    slot_id = Column(String, primary_key=True)
    area_id = Column(String, ForeignKey("Parking_Area.area_id", ondelete="CASCADE"))
    slot_number = Column(Integer, nullable=False)
    status = Column(Enum(SlotStatus), default=SlotStatus.available)
    block_expiry_time = Column(DateTime)

    area = relationship("ParkingAreaModel", back_populates="slots")
    bookings = relationship("BookingModel", back_populates="slot")

class BookingModel(Base):
    __tablename__ = "Booking"
    booking_id = Column(String, primary_key=True)
    user_id = Column(String, ForeignKey("Users.user_id"))
    vehicle_id = Column(String, ForeignKey("Vehicle.vehicle_id"))
    slot_id = Column(String, ForeignKey("Slot.slot_id"))
    booking_time = Column(DateTime, default=datetime.datetime.utcnow)
    booking_status = Column(Enum(BookingStatus), default=BookingStatus.blocked)

    slot = relationship("SlotModel", back_populates="bookings")
    logs = relationship("LogModel", back_populates="booking")

class LogModel(Base):
    __tablename__ = "Entry_Exit_Log"
    log_id = Column(String, primary_key=True)
    booking_id = Column(String, ForeignKey("Booking.booking_id"))
    entry_time = Column(DateTime, default=datetime.datetime.utcnow)
    exit_time = Column(DateTime)
    total_amount = Column(Float, default=0.0)
    penalty_amount = Column(Float, default=0.0)
    payment_status = Column(Enum(PaymentStatus), default=PaymentStatus.pending)
    payment_method = Column(Enum(PaymentMethod))
    payment_time = Column(DateTime)

    booking = relationship("BookingModel", back_populates="logs")
