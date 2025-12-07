-- WhatsApp Session Table
CREATE TABLE IF NOT EXISTS whatsapp_session (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_data TEXT,
  qr_code TEXT,
  is_connected INTEGER NOT NULL DEFAULT 0,
  phone_number TEXT,
  connected_at TEXT,
  last_activity TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT
);

-- WhatsApp Messages Log Table
CREATE TABLE IF NOT EXISTS whatsapp_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  to TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'text',
  status TEXT NOT NULL DEFAULT 'pending',
  related_type TEXT,
  related_id INTEGER,
  sent_at TEXT,
  delivered_at TEXT,
  error TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_status ON whatsapp_messages(status);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_related ON whatsapp_messages(related_type, related_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_created_at ON whatsapp_messages(created_at);

