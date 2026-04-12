-- --- CLEANUP EXISTING CONFLICTS (FRESH START) ---
DROP TABLE IF EXISTS entry_exit_log CASCADE;
DROP TABLE IF EXISTS booking CASCADE;
DROP TABLE IF EXISTS slot CASCADE;
DROP TABLE IF EXISTS parking_area CASCADE;
DROP TABLE IF EXISTS vehicle CASCADE;
DROP TABLE IF EXISTS owners CASCADE;
DROP TABLE IF EXISTS users CASCADE;

DROP TYPE IF EXISTS parking_type CASCADE;
DROP TYPE IF EXISTS slot_status CASCADE;
DROP TYPE IF EXISTS booking_status CASCADE;
DROP TYPE IF EXISTS payment_status CASCADE;
DROP TYPE IF EXISTS payment_method CASCADE;

-- --- INITIALIZE TYPES ---
CREATE TYPE parking_type AS ENUM ('normal_land', 'multi_level');
CREATE TYPE slot_status AS ENUM ('available', 'reserved', 'occupied', 'payment_pending', 'offline');
CREATE TYPE booking_status AS ENUM ('blocked', 'awaiting_checkin', 'confirmed', 'cancelled', 'completed');
CREATE TYPE payment_status AS ENUM ('pending', 'paid');
CREATE TYPE payment_method AS ENUM ('cash', 'fastag');

-- --- TABLES ---

-- 1. users
CREATE TABLE users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone_number TEXT NOT NULL,
    password TEXT NOT NULL,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. owners
CREATE TABLE owners (
    owner_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone_number TEXT NOT NULL,
    password TEXT NOT NULL,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. vehicle
CREATE TABLE vehicle (
    vehicle_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(user_id) ON DELETE CASCADE,
    vehicle_number TEXT UNIQUE NOT NULL,
    vehicle_type TEXT NOT NULL,
    fastag_id TEXT UNIQUE
);

-- 4. parking_area
CREATE TABLE parking_area (
    area_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    area_name TEXT NOT NULL,
    address TEXT NOT NULL DEFAULT 'Not Provided',
    area_latitude DOUBLE PRECISION NOT NULL,
    area_longitude DOUBLE PRECISION NOT NULL,
    parking_type parking_type NOT NULL,
    total_slots INTEGER NOT NULL DEFAULT 0,
    price_per_hour DOUBLE PRECISION NOT NULL DEFAULT 50.0,
    fine_per_min DOUBLE PRECISION NOT NULL DEFAULT 2.0,
    grace_time INTEGER NOT NULL DEFAULT 10,
    is_online BOOLEAN DEFAULT TRUE,
    owner_id UUID REFERENCES owners(owner_id) ON DELETE SET NULL
);

-- 5. slot
CREATE TABLE slot (
    slot_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    area_id UUID REFERENCES parking_area(area_id) ON DELETE CASCADE,
    slot_number TEXT NOT NULL,
    vehicle_type TEXT NOT NULL DEFAULT 'car',
    status slot_status NOT NULL DEFAULT 'available',
    block_expiry_time TIMESTAMP WITH TIME ZONE
);

-- 6. booking
CREATE TABLE booking (
    booking_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(user_id),
    vehicle_id UUID REFERENCES vehicle(vehicle_id),
    slot_id UUID REFERENCES slot(slot_id),
    booking_time TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    checkin_time TIMESTAMP WITH TIME ZONE,
    checkout_time TIMESTAMP WITH TIME ZONE,
    booking_status booking_status NOT NULL DEFAULT 'blocked'
);

-- 7. entry_exit_log
CREATE TABLE entry_exit_log (
    log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID REFERENCES booking(booking_id),
    entry_time TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    exit_time TIMESTAMP WITH TIME ZONE,
    total_amount DOUBLE PRECISION DEFAULT 0,
    penalty_amount DOUBLE PRECISION DEFAULT 0,
    payment_status payment_status NOT NULL DEFAULT 'pending',
    payment_method payment_method,
    payment_time TIMESTAMP WITH TIME ZONE
);

-- --- INDEXES ---
CREATE INDEX idx_slot_status ON slot(status);
CREATE INDEX idx_booking_user ON booking(user_id);
CREATE INDEX idx_log_payment ON entry_exit_log(payment_status);
