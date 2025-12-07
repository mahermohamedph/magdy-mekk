import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * إنشاء جداول التحويلات بين الإدارات إذا لم تكن موجودة
 */
async function createDepartmentTransfersTables() {
  console.log('🔄 إنشاء جداول التحويلات بين الإدارات...\n');

  try {
    const dbPath = process.env.DATABASE_URL || './data/app.db';
    const sqlite = new Database(dbPath);

    // إنشاء جدول department_transfers
    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS department_transfers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        source_department TEXT NOT NULL,
        source_type TEXT NOT NULL,
        source_id INTEGER NOT NULL,
        source_code TEXT,
        customer_name TEXT,
        customer_id INTEGER,
        target_department TEXT NOT NULL,
        target_type TEXT,
        amount REAL NOT NULL,
        currency TEXT NOT NULL DEFAULT 'EGP',
        notes TEXT,
        transfer_reason TEXT,
        priority TEXT DEFAULT 'normal',
        deadline TEXT,
        deadline_reminder_sent INTEGER DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'pending',
        reviewed_at TEXT,
        reviewed_by INTEGER REFERENCES users(id),
        review_notes TEXT,
        forwarded_to_accountant INTEGER DEFAULT 0,
        accountant_transfer_id INTEGER,
        returned_at TEXT,
        returned_by INTEGER REFERENCES users(id),
        return_reason TEXT,
        cancelled_at TEXT,
        cancelled_by INTEGER REFERENCES users(id),
        cancellation_reason TEXT,
        meta TEXT,
        created_by INTEGER REFERENCES users(id),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_by INTEGER REFERENCES users(id),
        updated_at TEXT
      );

      CREATE TABLE IF NOT EXISTS department_transfer_comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        transfer_id INTEGER NOT NULL REFERENCES department_transfers(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id),
        comment TEXT NOT NULL,
        mentioned_user_ids TEXT,
        attachments TEXT,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_dept_transfers_source ON department_transfers(source_department, source_type, source_id);
      CREATE INDEX IF NOT EXISTS idx_dept_transfers_target ON department_transfers(target_department, status);
      CREATE INDEX IF NOT EXISTS idx_dept_transfers_status ON department_transfers(status);
      CREATE INDEX IF NOT EXISTS idx_dept_transfers_created ON department_transfers(created_at);
      CREATE INDEX IF NOT EXISTS idx_dept_transfers_priority ON department_transfers(priority);
      CREATE INDEX IF NOT EXISTS idx_dept_transfers_deadline ON department_transfers(deadline);
      CREATE INDEX IF NOT EXISTS idx_transfer_comments_transfer ON department_transfer_comments(transfer_id);
      CREATE INDEX IF NOT EXISTS idx_transfer_comments_user ON department_transfer_comments(user_id);
    `);

    console.log('✅ تم إنشاء الجداول بنجاح!');

    // التحقق من الأعمدة
    const tableInfo = sqlite.prepare("PRAGMA table_info(department_transfers)").all();
    console.log(`\n✅ جدول department_transfers يحتوي على ${tableInfo.length} عمود`);

    sqlite.close();
  } catch (error) {
    console.error('❌ خطأ في إنشاء الجداول:', error);
    process.exit(1);
  }
}

createDepartmentTransfersTables();

