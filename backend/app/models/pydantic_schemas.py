from pydantic import BaseModel, EmailStr
from typing import List, Optional
from datetime import datetime
from uuid import UUID
from .sqlalchemy_models import ParkingType, SlotStatus, BookingStatus, PaymentStatus, PaymentMethod

# --- USER SCHEMAS ---
class UserBase(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    phone_number: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None

class UserCreate(UserBase):
    password: str

class UserProfile(UserBase):
    user_id: UUID
    class Config: from_attributes = True

# --- OWNER SCHEMAS ---
class OwnerBase(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    phone_number: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None

class OwnerCreate(OwnerBase):
    password: str
    # Parking Area Details
    area_name: str
    address: str
    area_latitude: float
    area_longitude: float
    parking_type: ParkingType
    total_slots: int
    price_per_hour: float
    fine_per_min: float
    grace_time: int

class OwnerProfile(OwnerBase):
    owner_id: UUID
    class Config: from_attributes = True

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

# --- VEHICLE SCHEMAS ---
class VehicleBase(BaseModel):
    vehicle_number: str
    vehicle_type: str
    fastag_id: Optional[str] = None

class VehicleCreate(VehicleBase):
    user_id: Optional[str] = None

class VehicleProfile(VehicleBase):
    vehicle_id: str
    class Config: from_attributes = True

# --- PARKING SCHEMAS ---
class ParkingAreaBase(BaseModel):
    area_name: str
    address: str
    area_latitude: float
    area_longitude: float
    parking_type: ParkingType
    total_slots: int
    price_per_hour: float
    fine_per_min: float
    grace_time: int
    is_online: Optional[bool] = True

class ParkingAreaCreate(ParkingAreaBase):
    owner_id: Optional[str] = None

class ParkingAreaProfile(ParkingAreaBase):
    area_id: UUID
    owner_id: Optional[UUID]
    class Config: from_attributes = True

class UpdateSlotsRequest(BaseModel):
    total_slots: int

# --- SLOT SCHEMAS ---
class SlotProfile(BaseModel):
    slot_id: UUID
    slot_number: str
    vehicle_type: str
    status: SlotStatus
    block_expiry_time: Optional[datetime]
    class Config: from_attributes = True

# --- BOOKING & LOGS ---
class BookingRequest(BaseModel):
    user_id: UUID
    vehicle_id: UUID
    slot_id: UUID
    user_lat: float
    user_lng: float

class BookingProfile(BaseModel):
    booking_id: UUID
    booking_time: datetime
    checkin_time: Optional[datetime] = None
    checkout_time: Optional[datetime] = None
    booking_status: BookingStatus
    vehicle_number: Optional[str] = None
    vehicle_type: Optional[str] = None
    user_name: Optional[str] = None
    slot: Optional[SlotProfile] = None
    
    @classmethod
    def from_orm(cls, obj):
        # Flatten relationships for the frontend
        profile = super().from_orm(obj)
        if obj.vehicle:
            profile.vehicle_number = obj.vehicle.vehicle_number
            profile.vehicle_type = obj.vehicle.vehicle_type
        if obj.user:
            profile.user_name = f"{obj.user.first_name} {obj.user.last_name}"
        return profile

    class Config: from_attributes = True

class EntryRequest(BaseModel):
    booking_id: UUID

class ExitRequest(BaseModel):
    log_id: UUID
    payment_method: PaymentMethod

class PaymentUpdate(BaseModel):
    log_id: UUID
    status: PaymentStatus
