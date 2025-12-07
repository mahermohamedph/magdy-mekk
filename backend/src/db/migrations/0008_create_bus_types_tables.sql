-- Migration: Create Bus Types & Advanced Layout System
-- نظام متقدم لأنواع الحافلات والتكوينات

-- Create bus_types table
CREATE TABLE IF NOT EXISTS bus_types (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  default_capacity INTEGER NOT NULL,
  seating_layout TEXT NOT NULL,
  layout_config TEXT NOT NULL,
  default_vip_seats TEXT,
  description TEXT,
  image_url TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT
);

-- Create bus_layout_configs table
CREATE TABLE IF NOT EXISTS bus_layout_configs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bus_id INTEGER NOT NULL UNIQUE,
  bus_type_id INTEGER NOT NULL,
  total_seats INTEGER NOT NULL,
  custom_layout TEXT,
  vip_seats TEXT,
  disabled_seats TEXT,
  wheelchair_seats TEXT,
  vip_price_multiplier REAL NOT NULL DEFAULT 1.5,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT,
  FOREIGN KEY (bus_id) REFERENCES buses(id) ON DELETE CASCADE,
  FOREIGN KEY (bus_type_id) REFERENCES bus_types(id)
);

-- Create bus_seat_details table
CREATE TABLE IF NOT EXISTS bus_seat_details (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bus_id INTEGER NOT NULL,
  layout_config_id INTEGER NOT NULL,
  seat_number TEXT NOT NULL,
  row_number INTEGER NOT NULL,
  column_position TEXT NOT NULL,
  seat_type TEXT NOT NULL DEFAULT 'normal',
  is_window_seat INTEGER NOT NULL DEFAULT 0,
  is_aisle_seat INTEGER NOT NULL DEFAULT 0,
  is_near_door INTEGER NOT NULL DEFAULT 0,
  is_near_bathroom INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (bus_id) REFERENCES buses(id) ON DELETE CASCADE,
  FOREIGN KEY (layout_config_id) REFERENCES bus_layout_configs(id) ON DELETE CASCADE
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_bus_layout_configs_bus_id ON bus_layout_configs(bus_id);
CREATE INDEX IF NOT EXISTS idx_bus_layout_configs_bus_type_id ON bus_layout_configs(bus_type_id);
CREATE INDEX IF NOT EXISTS idx_bus_seat_details_bus_id ON bus_seat_details(bus_id);
CREATE INDEX IF NOT EXISTS idx_bus_seat_details_layout_config_id ON bus_seat_details(layout_config_id);
CREATE INDEX IF NOT EXISTS idx_bus_seat_details_seat_number ON bus_seat_details(seat_number);
