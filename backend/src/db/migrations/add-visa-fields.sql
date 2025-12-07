-- Add more fields to visas table for complete functionality
ALTER TABLE visas ADD COLUMN country TEXT;
ALTER TABLE visas ADD COLUMN visa_number TEXT;
ALTER TABLE visas ADD COLUMN embassy TEXT;
ALTER TABLE visas ADD COLUMN travel_date TEXT;
ALTER TABLE visas ADD COLUMN return_date TEXT;
ALTER TABLE visas ADD COLUMN group_id INTEGER;
ALTER TABLE visas ADD COLUMN package_type TEXT;
ALTER TABLE visas ADD COLUMN total_cost REAL;
ALTER TABLE visas ADD COLUMN paid_amount REAL DEFAULT 0;
ALTER TABLE visas ADD COLUMN documents TEXT; -- JSON array of document paths

-- Create hajj_umrah_groups table
CREATE TABLE IF NOT EXISTS hajj_umrah_groups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  type TEXT NOT NULL, -- hajj or umrah
  leader_name TEXT,
  leader_phone TEXT,
  capacity INTEGER DEFAULT 50,
  current_members INTEGER DEFAULT 0,
  travel_date TEXT,
  return_date TEXT,
  status TEXT DEFAULT 'preparing', -- preparing, active, completed
  notes TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT
);
