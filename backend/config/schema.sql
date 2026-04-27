-- ============================================
-- TruckApp Database Schema (PostgreSQL / NeonDB)
-- ============================================

-- Users table (both driver and customer)
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(15) UNIQUE NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(10) NOT NULL CHECK (role IN ('driver', 'customer')),
    rating DECIMAL(3,1) DEFAULT 10.0,
    total_ratings INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Driver profiles
CREATE TABLE IF NOT EXISTS driver_profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    vehicle_type VARCHAR(50) NOT NULL,
    vehicle_type_custom VARCHAR(100),
    truck_model VARCHAR(100),
    height DECIMAL(6,2),
    width DECIMAL(6,2),
    length DECIMAL(6,2),
    carrying_capacity DECIMAL(8,2),
    cost_per_km DECIMAL(6,2) NOT NULL,
    num_tyres INTEGER,
    four_by_four BOOLEAN DEFAULT FALSE,
    primary_image VARCHAR(255),
    images TEXT[],
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Driver availability (live location)
CREATE TABLE IF NOT EXISTS driver_availability (
    id SERIAL PRIMARY KEY,
    driver_id INTEGER REFERENCES users(id) ON DELETE CASCADE UNIQUE,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Customer profiles
CREATE TABLE IF NOT EXISTS customer_profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Ride requests / bookings
CREATE TABLE IF NOT EXISTS rides (
    id SERIAL PRIMARY KEY,
    customer_id INTEGER REFERENCES users(id),
    driver_id INTEGER REFERENCES users(id),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending','accepted','in_progress','completed','cancelled')),

    -- Goods details
    goods_height DECIMAL(6,2),
    goods_width DECIMAL(6,2),
    goods_length DECIMAL(6,2),
    goods_type VARCHAR(50),
    goods_type_custom VARCHAR(100),
    vehicle_type_requested VARCHAR(50),

    -- Locations
    pickup_lat DECIMAL(10,8),
    pickup_lng DECIMAL(11,8),
    pickup_address TEXT,
    dropoff_lat DECIMAL(10,8),
    dropoff_lng DECIMAL(11,8),
    dropoff_address TEXT,

    -- Fare
    distance_km DECIMAL(8,2),
    base_fare DECIMAL(8,2),
    cost_per_km DECIMAL(6,2),
    surge_multiplier DECIMAL(4,2) DEFAULT 1.0,
    total_fare DECIMAL(8,2),
    platform_fee DECIMAL(6,2) DEFAULT 10.0,

    -- Payment
    payment_status VARCHAR(20) DEFAULT 'pending' CHECK (payment_status IN ('pending','paid','refunded')),

    -- Timestamps
    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    accepted_at TIMESTAMP,
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    cancelled_at TIMESTAMP,
    cancel_reason TEXT
);

-- Ratings
CREATE TABLE IF NOT EXISTS ratings (
    id SERIAL PRIMARY KEY,
    ride_id INTEGER REFERENCES rides(id),
    rated_by INTEGER REFERENCES users(id),
    rated_user INTEGER REFERENCES users(id),
    rating INTEGER CHECK (rating BETWEEN 1 AND 10),
    feedback TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_driver_availability_location ON driver_availability(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_rides_customer ON rides(customer_id);
CREATE INDEX IF NOT EXISTS idx_rides_driver ON rides(driver_id);
CREATE INDEX IF NOT EXISTS idx_rides_status ON rides(status);
