-- Migration: Add bus_trip_id to bookings table
-- This links bookings to specific bus trips for transport management

-- Add bus_trip_id column (nullable, since old bookings don't have assignments)
ALTER TABLE bookings ADD COLUMN bus_trip_id INTEGER REFERENCES bus_trips(id);

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_bookings_bus_trip_id ON bookings(bus_trip_id);

-- Add updated_at column if not exists (for tracking changes)
-- Note: This may already exist, so we use CREATE IF NOT EXISTS pattern








