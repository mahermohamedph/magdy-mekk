-- Migration: Add passengers field to b2b_transport_bookings table
-- Date: 2024-12-20
-- Description: Add passengers JSON field to support multiple passengers per booking

-- Add passengers column to b2b_transport_bookings table
ALTER TABLE `b2b_transport_bookings` ADD COLUMN `passengers` text;

-- Note: passengers field will store JSON array of passenger objects:
-- [{"name": "اسم المسافر", "phone": "رقم الهاتف", "seatNumber": "رقم المقعد"}, ...]

