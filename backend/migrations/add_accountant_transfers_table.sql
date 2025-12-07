-- Migration: create accountant_transfers table

CREATE TABLE IF NOT EXISTS accountant_transfers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,

  source_type TEXT NOT NULL,
  source_id INTEGER NOT NULL,
  source_code TEXT,
  customer_name TEXT,

  employee_id INTEGER REFERENCES users(id),

  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'EGP',
  suggested_payment_method_id INTEGER REFERENCES payment_methods(id),

  status TEXT NOT NULL DEFAULT 'pending',
  notes TEXT,
  accountant_notes TEXT,

  destination_payment_method_id INTEGER REFERENCES payment_methods(id),
  confirmed_amount REAL,
  confirmed_by INTEGER REFERENCES users(id),
  confirmed_at TEXT,

  returned_by INTEGER REFERENCES users(id),
  returned_at TEXT,
  return_reason TEXT,

  meta TEXT,

  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  updated_by INTEGER REFERENCES users(id),
  updated_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_accountant_transfers_source ON accountant_transfers(source_type, source_id);
CREATE INDEX IF NOT EXISTS idx_accountant_transfers_status ON accountant_transfers(status);




