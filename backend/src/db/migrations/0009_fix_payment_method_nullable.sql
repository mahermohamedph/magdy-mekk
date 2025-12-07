-- Migration: جعل payment_method nullable/optional
-- Date: 2025-10-02
-- Description: إصلاح NOT NULL constraint على payment_method

-- SQLite doesn't support ALTER COLUMN directly
-- We need to use a workaround with a temporary table

-- Disable foreign key constraints temporarily
PRAGMA foreign_keys=OFF;

-- 1. Create a new bookings table with the correct schema
CREATE TABLE bookings_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_code TEXT NOT NULL UNIQUE,
  customer_id INTEGER NOT NULL,
  customer_code TEXT NOT NULL,
  employee_id INTEGER NOT NULL,
  partner_id INTEGER,
  package_id INTEGER,
  trip_date TEXT NOT NULL,
  location TEXT NOT NULL,
  hotel_id INTEGER,
  nights INTEGER NOT NULL,
  adults_count INTEGER NOT NULL,
  children_count INTEGER NOT NULL DEFAULT 0,
  base_price_pp REAL NOT NULL,
  child_price REAL NOT NULL DEFAULT 0,
  base_bus_seats INTEGER NOT NULL DEFAULT 0,
  base_bus_seat_price REAL NOT NULL DEFAULT 0,
  extra_bus_seats INTEGER NOT NULL DEFAULT 0,
  extra_bus_seat_price REAL NOT NULL DEFAULT 0,
  rooms_count INTEGER NOT NULL,
  total_price REAL NOT NULL,
  paid_amount REAL NOT NULL DEFAULT 0,
  remaining_amount REAL NOT NULL,
  discount_amount REAL NOT NULL DEFAULT 0,
  payment_method TEXT DEFAULT 'cash',  -- NOW NULLABLE with default
  payment_method_id INTEGER REFERENCES payment_methods(id),
  bus_collection REAL NOT NULL DEFAULT 0,
  expenses_total REAL NOT NULL DEFAULT 0,
  expenses_details TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT,
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (employee_id) REFERENCES users(id),
  FOREIGN KEY (partner_id) REFERENCES partners(id),
  FOREIGN KEY (package_id) REFERENCES packages(id),
  FOREIGN KEY (hotel_id) REFERENCES hotels(id)
);

-- 2. Copy all data from old table to new table
-- Handle columns with defaults
INSERT INTO bookings_new (
  id, booking_code, customer_id, customer_code, employee_id, partner_id, package_id,
  trip_date, location, hotel_id, nights, adults_count, children_count,
  base_price_pp, child_price, base_bus_seats, base_bus_seat_price,
  extra_bus_seats, extra_bus_seat_price, rooms_count, total_price,
  paid_amount, remaining_amount, discount_amount, payment_method, payment_method_id,
  bus_collection, expenses_total, expenses_details, status, notes, created_at, updated_at
)
SELECT 
  id, booking_code, customer_id, customer_code, employee_id, partner_id, package_id,
  trip_date, location, hotel_id, nights, adults_count, 
  COALESCE(children_count, 0),
  base_price_pp, COALESCE(child_price, 0), COALESCE(base_bus_seats, 0), COALESCE(base_bus_seat_price, 0),
  COALESCE(extra_bus_seats, 0), COALESCE(extra_bus_seat_price, 0), rooms_count, total_price,
  COALESCE(paid_amount, 0), remaining_amount, COALESCE(discount_amount, 0), 
  COALESCE(payment_method, 'cash'), payment_method_id,
  COALESCE(bus_collection, 0), COALESCE(expenses_total, 0), expenses_details, 
  COALESCE(status, 'pending'), notes, created_at, updated_at
FROM bookings;

-- 3. Drop old table
DROP TABLE bookings;

-- 4. Rename new table to original name
ALTER TABLE bookings_new RENAME TO bookings;

-- 5. Recreate indexes
CREATE INDEX IF NOT EXISTS idx_bookings_customer_id ON bookings(customer_id);
CREATE INDEX IF NOT EXISTS idx_bookings_employee_id ON bookings(employee_id);
CREATE INDEX IF NOT EXISTS idx_bookings_trip_date ON bookings(trip_date);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_payment_method_id ON bookings(payment_method_id);
CREATE INDEX IF NOT EXISTS idx_bookings_created_at ON bookings(created_at);

-- Re-enable foreign key constraints
PRAGMA foreign_keys=ON;

