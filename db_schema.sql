-- --- INITIALIZE TYPES (SAFE) ---
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'parking_type') THEN
        CREATE TYPE parking_type AS ENUM ('normal_land', 'multi_level');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'slot_status') THEN
        CREATE TYPE slot_status AS ENUM ('available', 'blocked', 'occupied');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'booking_status') THEN
        CREATE TYPE booking_status AS ENUM ('blocked', 'confirmed', 'cancelled', 'completed');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_status') THEN
        CREATE TYPE payment_status AS ENUM ('pending', 'paid');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_method') THEN
        CREATE TYPE payment_method AS ENUM ('cash', 'fastag');
    END IF;
END $$;

-- --- TABLES ---

-- 1. Users
CREATE TABLE IF NOT EXISTS Users (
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

-- 2. Owners
CREATE TABLE IF NOT EXISTS Owners (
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

-- 3. Vehicle
CREATE TABLE IF NOT EXISTS Vehicle (
    vehicle_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES Users(user_id) ON DELETE CASCADE,
    vehicle_number TEXT UNIQUE NOT NULL,
    vehicle_type TEXT NOT NULL,
    fastag_id TEXT UNIQUE
);

-- 4. ParkingArea
CREATE TABLE IF NOT EXISTS Parking_Area (
    area_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    area_name TEXT NOT NULL,
    area_latitude DOUBLE PRECISION NOT NULL,
    area_longitude DOUBLE PRECISION NOT NULL,
    parking_type parking_type NOT NULL,
    total_slots INTEGER NOT NULL DEFAULT 0,
    owner_id UUID REFERENCES Owners(owner_id) ON DELETE SET NULL
);

-- 4. Slot (SYSTEM CONTROLLED)
CREATE TABLE IF NOT EXISTS Slot (
    slot_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    area_id UUID REFERENCES Parking_Area(area_id) ON DELETE CASCADE,
    slot_number INTEGER NOT NULL,
    status slot_status NOT NULL DEFAULT 'available',
    block_expiry_time TIMESTAMP WITH TIME ZONE
);

-- 5. Booking
CREATE TABLE IF NOT EXISTS Booking (
    booking_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES Users(user_id),
    vehicle_id UUID REFERENCES Vehicle(vehicle_id),
    slot_id UUID REFERENCES Slot(slot_id),
    booking_time TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    booking_status booking_status NOT NULL DEFAULT 'blocked'
);

-- 6. Entry_Exit_Log
CREATE TABLE IF NOT EXISTS Entry_Exit_Log (
    log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID REFERENCES Booking(booking_id),
    entry_time TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    exit_time TIMESTAMP WITH TIME ZONE,
    total_amount DOUBLE PRECISION DEFAULT 0,
    penalty_amount DOUBLE PRECISION DEFAULT 0,
    payment_status payment_status NOT NULL DEFAULT 'pending',
    payment_method payment_method,
    payment_time TIMESTAMP WITH TIME ZONE
);

-- --- SEED DEFAULT ADMIN (SAFE) ---
INSERT INTO Users (first_name, last_name, email, phone_number, password)
VALUES ('System', 'Admin', 'admin@parking.com', '0000000000', 'admin123')
ON CONFLICT (email) DO UPDATE SET password = 'admin123';

-- --- INDEXES ---
CREATE INDEX IF NOT EXISTS idx_slot_status ON Slot(status);
CREATE INDEX IF NOT EXISTS idx_booking_user ON Booking(user_id);
CREATE INDEX IF NOT EXISTS idx_log_payment ON Entry_Exit_Log(payment_status);
