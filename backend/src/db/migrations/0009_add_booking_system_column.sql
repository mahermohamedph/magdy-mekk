-- Add bookingSystem column to track which booking system was used
ALTER TABLE bus_seat_reservations 
ADD COLUMN booking_system TEXT DEFAULT 'old' CHECK (booking_system IN ('old', 'new'));

-- Update existing records to be 'old' system by default
UPDATE bus_seat_reservations 
SET booking_system = 'old' 
WHERE booking_system IS NULL;
