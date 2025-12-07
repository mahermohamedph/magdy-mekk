-- WhatsApp Sessions Table
CREATE TABLE IF NOT EXISTS whatsapp_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phone TEXT,
  qr_code TEXT,
  status TEXT NOT NULL DEFAULT 'disconnected',
  connected_at TEXT,
  disconnected_at TEXT,
  last_error TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT
);

-- WhatsApp Messages Table
CREATE TABLE IF NOT EXISTS whatsapp_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  to TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'text',
  media_path TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  retry_count INTEGER NOT NULL DEFAULT 0,
  max_retries INTEGER NOT NULL DEFAULT 3,
  error_message TEXT,
  sent_at TEXT,
  delivered_at TEXT,
  read_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- WhatsApp Templates Table
CREATE TABLE IF NOT EXISTS whatsapp_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  content TEXT NOT NULL,
  variables TEXT,
  description TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT
);

-- WhatsApp Logs Table
CREATE TABLE IF NOT EXISTS whatsapp_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  action TEXT NOT NULL,
  data TEXT,
  level TEXT NOT NULL DEFAULT 'info',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create Indexes
CREATE INDEX IF NOT EXISTS idx_messages_status ON whatsapp_messages(status);
CREATE INDEX IF NOT EXISTS idx_messages_to ON whatsapp_messages(to);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON whatsapp_messages(created_at);
CREATE INDEX IF NOT EXISTS idx_logs_action ON whatsapp_logs(action);
CREATE INDEX IF NOT EXISTS idx_logs_created_at ON whatsapp_logs(created_at);

-- Insert Default Templates
INSERT OR IGNORE INTO whatsapp_templates (name, content, variables, description) VALUES
  ('booking_receipt', 'مرحباً {{customerName}}! 🎉\n\nتم تأكيد حجزك رقم: {{bookingCode}}\n\nالتفاصيل:\n📅 التاريخ: {{tripDate}}\n📍 الوجهة: {{city}}\n🏨 الفندق: {{hotel}}\n💰 الإجمالي: {{totalPrice}} جنيه\n✅ المدفوع: {{paidAmount}} جنيه\n⏳ المتبقي: {{remainingAmount}} جنيه\n\nشكراً لثقتكم! 🙏', '["customerName", "bookingCode", "tripDate", "city", "hotel", "totalPrice", "paidAmount", "remainingAmount"]', 'إيصال الحجز'),
  ('payment_received', 'شكراً {{customerName}}! 💚\n\nتم استلام دفعة بقيمة {{amount}} جنيه للحجز {{bookingCode}}\n\nالمتبقي: {{remaining}} جنيه\n\nنشكرك على ثقتك! 🌟', '["customerName", "amount", "bookingCode", "remaining"]', 'تأكيد استلام دفعة'),
  ('trip_reminder', 'تذكير هام! ⏰\n\nعزيزي/ة {{customerName}},\n\nموعد رحلتك قريب!\n📅 التاريخ: {{tripDate}}\n⏰ الوقت: {{tripTime}}\n📍 نقطة التجمع: {{meetingPoint}}\n\nيُرجى التواجد قبل الموعد بـ 15 دقيقة.\n\nرحلة سعيدة! ✈️', '["customerName", "tripDate", "tripTime", "meetingPoint"]', 'تذكير بموعد الرحلة'),
  ('follow_up', 'مرحباً {{customerName}}! 👋\n\nنود المتابعة معك بخصوص {{subject}}\n\nنحن هنا لخدمتك! للاستفسار:\n📞 {{phone}}\n\nشكراً! 🌟', '["customerName", "subject", "phone"]', 'متابعة مع العميل');

