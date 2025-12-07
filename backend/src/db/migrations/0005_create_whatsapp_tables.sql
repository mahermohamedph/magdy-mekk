-- Create WhatsApp Session table
CREATE TABLE IF NOT EXISTS whatsapp_session (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_data TEXT,
  qr_code TEXT,
  is_connected INTEGER DEFAULT 0 NOT NULL,
  phone_number TEXT,
  connected_at TEXT,
  last_activity TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TEXT
);

-- Create WhatsApp Messages table
CREATE TABLE IF NOT EXISTS whatsapp_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  recipient TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT DEFAULT 'text' NOT NULL,
  status TEXT DEFAULT 'pending' NOT NULL,
  related_type TEXT,
  related_id INTEGER,
  sent_at TEXT,
  delivered_at TEXT,
  error TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_related ON whatsapp_messages(related_type, related_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_status ON whatsapp_messages(status);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_recipient ON whatsapp_messages(recipient);

