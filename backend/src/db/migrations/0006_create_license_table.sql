-- Create License System table
CREATE TABLE IF NOT EXISTS license_system (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  hardware_id TEXT NOT NULL UNIQUE,
  license_key TEXT NOT NULL UNIQUE,
  activated_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  days_purchased INTEGER NOT NULL,
  is_active INTEGER DEFAULT 1 NOT NULL,
  machine_info TEXT,
  last_check TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TEXT
);

-- Create License Checks Log (للمراقبة)
CREATE TABLE IF NOT EXISTS license_checks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  hardware_id TEXT NOT NULL,
  check_result TEXT NOT NULL,
  check_message TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_license_hardware ON license_system(hardware_id);
CREATE INDEX IF NOT EXISTS idx_license_active ON license_system(is_active);
CREATE INDEX IF NOT EXISTS idx_license_checks_hardware ON license_checks(hardware_id);

