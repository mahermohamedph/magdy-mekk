-- Migration: Advanced Treasury & Payment Methods System
-- نظام الخزنة وطرق الدفع المتقدم

-- =====================================================
-- Payment Methods Table (طرق الدفع التي تمتلكها الشركة)
-- =====================================================
CREATE TABLE IF NOT EXISTS payment_methods (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  
  -- Basic Info
  name TEXT NOT NULL,
  type TEXT NOT NULL, -- cash, instapay, vodafone_cash, bank_transfer, credit_card, other
  
  -- Account Details
  account_number TEXT,
  account_holder_name TEXT,
  bank_name TEXT,
  branch_name TEXT,
  iban TEXT,
  swift_code TEXT,
  
  -- Balance Tracking
  initial_balance REAL DEFAULT 0 NOT NULL,
  current_balance REAL DEFAULT 0 NOT NULL,
  
  -- Status & Settings
  is_active INTEGER DEFAULT 1 NOT NULL,
  is_primary INTEGER DEFAULT 0 NOT NULL,
  allow_booking_payments INTEGER DEFAULT 1 NOT NULL,
  allow_refunds INTEGER DEFAULT 1 NOT NULL,
  
  -- Additional Info
  description TEXT,
  notes TEXT,
  
  -- Metadata
  created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TEXT
);

-- =====================================================
-- Account Transactions Table (حركات الحسابات)
-- =====================================================
CREATE TABLE IF NOT EXISTS account_transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  
  -- Transaction Info
  transaction_code TEXT UNIQUE NOT NULL,
  payment_method_id INTEGER NOT NULL REFERENCES payment_methods(id),
  
  type TEXT NOT NULL, -- in, out
  amount REAL NOT NULL,
  balance_before REAL NOT NULL,
  balance_after REAL NOT NULL,
  
  -- Reference
  reference_type TEXT NOT NULL, -- booking, cancellation, expense, transfer, adjustment
  reference_id INTEGER,
  
  -- Details
  description TEXT NOT NULL,
  notes TEXT,
  
  -- Date & User
  transaction_date TEXT NOT NULL,
  created_by INTEGER,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- =====================================================
-- Booking Cancellations Table (إلغاء الحجوزات)
-- =====================================================
CREATE TABLE IF NOT EXISTS booking_cancellations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  
  -- Booking Reference
  booking_id INTEGER NOT NULL,
  booking_code TEXT NOT NULL,
  
  -- Cancellation Info
  cancellation_code TEXT UNIQUE NOT NULL,
  cancellation_date TEXT NOT NULL,
  cancellation_reason TEXT NOT NULL,
  
  -- Financial Details
  total_paid REAL NOT NULL,
  refund_amount REAL NOT NULL,
  deduction_amount REAL DEFAULT 0 NOT NULL,
  deduction_reason TEXT,
  
  -- Refund Method
  refund_method_id INTEGER REFERENCES payment_methods(id),
  refund_method TEXT,
  refund_reference TEXT,
  
  -- Customer Info (snapshot at cancellation)
  customer_id INTEGER,
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  
  -- Booking Info (snapshot at cancellation)
  trip_date TEXT,
  location TEXT,
  total_price REAL,
  
  -- Status
  status TEXT DEFAULT 'pending' NOT NULL,
  
  -- User & Approval
  cancelled_by INTEGER,
  approved_by INTEGER,
  approved_at TEXT,
  
  -- Notes
  notes TEXT,
  
  -- Metadata
  created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TEXT
);

-- =====================================================
-- Indexes for Performance
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_payment_methods_type ON payment_methods(type);
CREATE INDEX IF NOT EXISTS idx_payment_methods_active ON payment_methods(is_active);

CREATE INDEX IF NOT EXISTS idx_account_transactions_payment_method ON account_transactions(payment_method_id);
CREATE INDEX IF NOT EXISTS idx_account_transactions_date ON account_transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_account_transactions_reference ON account_transactions(reference_type, reference_id);
CREATE INDEX IF NOT EXISTS idx_account_transactions_code ON account_transactions(transaction_code);

CREATE INDEX IF NOT EXISTS idx_booking_cancellations_booking ON booking_cancellations(booking_id);
CREATE INDEX IF NOT EXISTS idx_booking_cancellations_code ON booking_cancellations(cancellation_code);
CREATE INDEX IF NOT EXISTS idx_booking_cancellations_date ON booking_cancellations(cancellation_date);
CREATE INDEX IF NOT EXISTS idx_booking_cancellations_status ON booking_cancellations(status);

-- =====================================================
-- Default Payment Methods (Seed Data)
-- =====================================================
INSERT INTO payment_methods (name, type, initial_balance, current_balance, is_primary, description) VALUES
('الخزنة النقدية', 'cash', 0, 0, 1, 'الخزنة الرئيسية - كاش'),
('انستاباي - الحساب الرئيسي', 'instapay', 0, 0, 0, 'حساب انستاباي للحجوزات'),
('فودافون كاش - الحساب الرئيسي', 'vodafone_cash', 0, 0, 0, 'محفظة فودافون كاش'),
('البنك الأهلي - حساب جاري', 'bank_transfer', 0, 0, 0, 'حساب بنكي جاري');

