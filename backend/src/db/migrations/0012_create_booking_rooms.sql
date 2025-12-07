-- Create booking_rooms table for multiple rooms per booking
CREATE TABLE IF NOT EXISTS `booking_rooms` (
    `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    `booking_id` integer NOT NULL,
    `room_type` text NOT NULL,
    `board_type` text NOT NULL,
    `created_at` text NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` text,
    FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE CASCADE
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS `idx_booking_rooms_booking_id` ON `booking_rooms`(`booking_id`);

