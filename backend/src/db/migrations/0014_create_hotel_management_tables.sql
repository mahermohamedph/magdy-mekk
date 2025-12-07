-- Migration: Create hotel management tables
-- Date: 2024-12-15

-- 1. Create hotel management companies table
CREATE TABLE IF NOT EXISTS `hotel_management_companies` (
    `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    `name` text NOT NULL UNIQUE,
    `type` text DEFAULT 'management' NOT NULL,
    `contact_person` text,
    `phone` text,
    `email` text,
    `address` text,
    `is_active` integer DEFAULT 1 NOT NULL,
    `notes` text,
    `created_by` integer,
    `created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
    `updated_at` text,
    FOREIGN KEY (`created_by`) REFERENCES `users`(`id`)
);

CREATE INDEX IF NOT EXISTS `idx_hotel_mgmt_companies_active` ON `hotel_management_companies`(`is_active`);

-- 2. Create managed hotels table
CREATE TABLE IF NOT EXISTS `managed_hotels` (
    `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    `management_company_id` integer NOT NULL,
    `name` text NOT NULL,
    `city` text NOT NULL,
    `country` text DEFAULT 'مصر',
    `stars` integer,
    `address` text,
    `phone` text,
    `email` text,
    `website` text,
    `room_count` integer,
    `facilities` text,
    `is_active` integer DEFAULT 1 NOT NULL,
    `notes` text,
    `created_by` integer,
    `created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
    `updated_at` text,
    FOREIGN KEY (`management_company_id`) REFERENCES `hotel_management_companies`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`created_by`) REFERENCES `users`(`id`)
);

CREATE INDEX IF NOT EXISTS `idx_managed_hotels_company` ON `managed_hotels`(`management_company_id`);
CREATE INDEX IF NOT EXISTS `idx_managed_hotels_city` ON `managed_hotels`(`city`);

-- 3. Create hotel pricing table (optional)
CREATE TABLE IF NOT EXISTS `hotel_pricing` (
    `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    `hotel_id` integer NOT NULL,
    `room_type` text NOT NULL,
    `board_type` text NOT NULL,
    `price_per_night` integer NOT NULL,
    `currency` text DEFAULT 'EGP',
    `season` text,
    `start_date` text,
    `end_date` text,
    `created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
    `updated_at` text,
    FOREIGN KEY (`hotel_id`) REFERENCES `managed_hotels`(`id`) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS `idx_hotel_pricing_hotel` ON `hotel_pricing`(`hotel_id`);

