-- SQLite-compatible schema for Smart Parking System

-- Enable foreign keys
PRAGMA foreign_keys = ON;

-- --- TABLES ---

-- 1. Users
CREATE TABLE IF NOT EXISTS Users (
    user_id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone_number TEXT NOT NULL,
    password TEXT NOT NULL,
    latitude REAL,
    longitude REAL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Owners
CREATE TABLE IF NOT EXISTS Owners (
    owner_id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone_number TEXT NOT NULL,
    password TEXT NOT NULL,
    latitude REAL,
    longitude REAL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. Vehicle
CREATE TABLE IF NOT EXISTS Vehicle (
    vehicle_id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
    user_id TEXT NOT NULL,
    vehicle_number TEXT NOT NULL,
    vehicle_type TEXT NOT NULL,
    fastag_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE
);

-- 4. Parking_Area
CREATE TABLE IF NOT EXISTS Parking_Area (
    area_id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
    area_name TEXT NOT NULL,
    area_latitude REAL NOT NULL,
    area_longitude REAL NOT NULL,
    parking_type TEXT NOT NULL CHECK (parking_type IN ('normal_land', 'multi_level')),
    total_slots INTEGER NOT NULL,
    owner_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_id) REFERENCES Owners(owner_id) ON DELETE SET NULL
);

-- 5. Slot
CREATE TABLE IF NOT EXISTS Slot (
    slot_id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
    area_id TEXT NOT NULL,
    slot_number INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'blocked', 'occupied')),
    block_expiry_time DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (area_id) REFERENCES Parking_Area(area_id) ON DELETE CASCADE,
    UNIQUE(area_id, slot_number)
);

-- 6. Booking
CREATE TABLE IF NOT EXISTS Booking (
    booking_id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
    user_id TEXT NOT NULL,
    vehicle_id TEXT NOT NULL,
    slot_id TEXT NOT NULL,
    booking_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    booking_status TEXT NOT NULL DEFAULT 'blocked' CHECK (booking_status IN ('blocked', 'confirmed', 'cancelled', 'completed')),
    FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (vehicle_id) REFERENCES Vehicle(vehicle_id) ON DELETE CASCADE,
    FOREIGN KEY (slot_id) REFERENCES Slot(slot_id) ON DELETE CASCADE
);

-- 7. Entry_Exit_Log
CREATE TABLE IF NOT EXISTS Entry_Exit_Log (
    log_id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
    booking_id TEXT NOT NULL,
    entry_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    exit_time DATETIME,
    total_amount REAL,
    payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid')),
    payment_method TEXT CHECK (payment_method IN ('cash', 'fastag')),
    payment_time DATETIME,
    FOREIGN KEY (booking_id) REFERENCES Booking(booking_id) ON DELETE CASCADE
);

-- --- SEED ADMIN USER ---
INSERT OR IGNORE INTO Owners (owner_id, first_name, last_name, email, phone_number, password, latitude, longitude)
VALUES ('550e8400-e29b-41d4-a716-446655440000', 'Admin', 'User', 'admin@parking.com', '0000000000', 'admin123', 12.9716, 77.5946);

-- --- INDEXES FOR PERFORMANCE ---
CREATE INDEX IF NOT EXISTS idx_users_email ON Users(email);
CREATE INDEX IF NOT EXISTS idx_owners_email ON Owners(email);
CREATE INDEX IF NOT EXISTS idx_vehicle_user_id ON Vehicle(user_id);
CREATE INDEX IF NOT EXISTS idx_parking_area_owner_id ON Parking_Area(owner_id);
CREATE INDEX IF NOT EXISTS idx_slot_area_id ON Slot(area_id);
CREATE INDEX IF NOT EXISTS idx_slot_status ON Slot(status);
CREATE INDEX IF NOT EXISTS idx_booking_user_id ON Booking(user_id);
CREATE INDEX IF NOT EXISTS idx_booking_slot_id ON Booking(slot_id);
CREATE INDEX IF NOT EXISTS idx_booking_status ON Booking(booking_status);
CREATE INDEX IF NOT EXISTS idx_log_booking_id ON Entry_Exit_Log(booking_id);