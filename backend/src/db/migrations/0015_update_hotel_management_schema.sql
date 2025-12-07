-- Migration: Update hotel management schema with new fields
-- Date: 2024-12-15
-- Note: SQLite doesn't support ADD COLUMN IF NOT EXISTS, so we just try to add and ignore errors

ALTER TABLE managed_hotels ADD COLUMN sea_view_rooms integer DEFAULT 0;
ALTER TABLE managed_hotels ADD COLUMN garden_view_rooms integer DEFAULT 0;
ALTER TABLE managed_hotels ADD COLUMN buy_price_per_night integer;
ALTER TABLE managed_hotels ADD COLUMN sell_price_per_night integer;
