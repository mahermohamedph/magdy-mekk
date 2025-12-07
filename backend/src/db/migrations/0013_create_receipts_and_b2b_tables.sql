-- Migration: Create receipts and B2B bookings tables
-- Date: 2024-12-15

-- 1. Create receipts table (unified receipt system)
CREATE TABLE IF NOT EXISTS `receipts` (
    `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    `receipt_number` text NOT NULL UNIQUE,
    `source_type` text NOT NULL,
    `source_id` integer NOT NULL,
    `company_id` integer,
    `customer_name` text NOT NULL,
    `customer_phone` text,
    `amount` real NOT NULL,
    `currency` text DEFAULT 'EGP' NOT NULL,
    `booking_details` text,
    `status` text DEFAULT 'active' NOT NULL,
    `notes` text,
    `created_by` integer,
    `created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
    `updated_at` text,
    `cancelled_at` text,
    `cancelled_by` integer,
    FOREIGN KEY (`created_by`) REFERENCES `users`(`id`),
    FOREIGN KEY (`cancelled_by`) REFERENCES `users`(`id`)
);

CREATE INDEX IF NOT EXISTS `idx_receipts_source` ON `receipts`(`source_type`, `source_id`);
CREATE INDEX IF NOT EXISTS `idx_receipts_receipt_number` ON `receipts`(`receipt_number`);
CREATE INDEX IF NOT EXISTS `idx_receipts_company` ON `receipts`(`company_id`);

-- 2. Add receipt_number to bookings table
ALTER TABLE `bookings` ADD COLUMN `receipt_number` text UNIQUE;
CREATE INDEX IF NOT EXISTS `idx_bookings_receipt_number` ON `bookings`(`receipt_number`);

-- 3. Add receipt_number to company_bookings table
ALTER TABLE `company_bookings` ADD COLUMN `receipt_number` text UNIQUE;
CREATE INDEX IF NOT EXISTS `idx_company_bookings_receipt_number` ON `company_bookings`(`receipt_number`);

-- 4. Create B2B Transport Bookings table
CREATE TABLE IF NOT EXISTS `b2b_transport_bookings` (
    `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    `receipt_number` text UNIQUE,
    `company_id` integer NOT NULL,
    `customer_name` text NOT NULL,
    `customer_phone` text,
    `bus_trip_id` integer NOT NULL,
    `seat_number` text NOT NULL,
    `seat_numbers` text,
    `selling_price` real NOT NULL,
    `cost_price` real DEFAULT 0,
    `paid_amount` real DEFAULT 0,
    `remaining_amount` real DEFAULT 0,
    `status` text DEFAULT 'confirmed' NOT NULL,
    `notes` text,
    `created_by` integer,
    `created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
    `updated_at` text,
    FOREIGN KEY (`company_id`) REFERENCES `companies`(`id`),
    FOREIGN KEY (`bus_trip_id`) REFERENCES `bus_trips`(`id`),
    FOREIGN KEY (`created_by`) REFERENCES `users`(`id`)
);

CREATE INDEX IF NOT EXISTS `idx_b2b_transport_company` ON `b2b_transport_bookings`(`company_id`);
CREATE INDEX IF NOT EXISTS `idx_b2b_transport_receipt` ON `b2b_transport_bookings`(`receipt_number`);

-- 5. Create B2B Hajj/Umrah/Visa Bookings table
CREATE TABLE IF NOT EXISTS `b2b_hajj_umrah_visa_bookings` (
    `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    `receipt_number` text UNIQUE,
    `company_id` integer NOT NULL,
    `booking_type` text NOT NULL,
    `customer_name` text NOT NULL,
    `customer_phone` text,
    `passport_number` text,
    `travel_date` text,
    `return_date` text,
    `package_details` text,
    `visa_type` text,
    `visa_country` text,
    `selling_price` real NOT NULL,
    `cost_price` real DEFAULT 0,
    `paid_amount` real DEFAULT 0,
    `remaining_amount` real DEFAULT 0,
    `status` text DEFAULT 'confirmed' NOT NULL,
    `notes` text,
    `created_by` integer,
    `created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
    `updated_at` text,
    FOREIGN KEY (`company_id`) REFERENCES `companies`(`id`),
    FOREIGN KEY (`created_by`) REFERENCES `users`(`id`)
);

CREATE INDEX IF NOT EXISTS `idx_b2b_hajj_company` ON `b2b_hajj_umrah_visa_bookings`(`company_id`);
CREATE INDEX IF NOT EXISTS `idx_b2b_hajj_receipt` ON `b2b_hajj_umrah_visa_bookings`(`receipt_number`);

-- 6. Create B2B Flight Bookings table
CREATE TABLE IF NOT EXISTS `b2b_flight_bookings` (
    `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    `receipt_number` text UNIQUE,
    `company_id` integer NOT NULL,
    `customer_name` text NOT NULL,
    `customer_phone` text,
    `passport_number` text,
    `flight_details` text,
    `departure_date` text,
    `return_date` text,
    `is_round_trip` integer DEFAULT 0,
    `selling_price` real NOT NULL,
    `cost_price` real DEFAULT 0,
    `paid_amount` real DEFAULT 0,
    `remaining_amount` real DEFAULT 0,
    `status` text DEFAULT 'confirmed' NOT NULL,
    `notes` text,
    `created_by` integer,
    `created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
    `updated_at` text,
    FOREIGN KEY (`company_id`) REFERENCES `companies`(`id`),
    FOREIGN KEY (`created_by`) REFERENCES `users`(`id`)
);

CREATE INDEX IF NOT EXISTS `idx_b2b_flight_company` ON `b2b_flight_bookings`(`company_id`);
CREATE INDEX IF NOT EXISTS `idx_b2b_flight_receipt` ON `b2b_flight_bookings`(`receipt_number`);

-- 7. Create B2B Room Bookings table
CREATE TABLE IF NOT EXISTS `b2b_room_bookings` (
    `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    `receipt_number` text UNIQUE,
    `company_id` integer NOT NULL,
    `booking_type` text NOT NULL,
    `customer_name` text NOT NULL,
    `customer_phone` text,
    `hotel_name` text,
    `room_type` text,
    `board_type` text,
    `travel_date` text,
    `nights` integer DEFAULT 1,
    `adults` integer DEFAULT 0,
    `children` integer DEFAULT 0,
    `selling_price` real NOT NULL,
    `cost_price` real DEFAULT 0,
    `paid_amount` real DEFAULT 0,
    `remaining_amount` real DEFAULT 0,
    `status` text DEFAULT 'confirmed' NOT NULL,
    `notes` text,
    `created_by` integer,
    `created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
    `updated_at` text,
    FOREIGN KEY (`company_id`) REFERENCES `companies`(`id`),
    FOREIGN KEY (`created_by`) REFERENCES `users`(`id`)
);

CREATE INDEX IF NOT EXISTS `idx_b2b_room_company` ON `b2b_room_bookings`(`company_id`);
CREATE INDEX IF NOT EXISTS `idx_b2b_room_receipt` ON `b2b_room_bookings`(`receipt_number`);

