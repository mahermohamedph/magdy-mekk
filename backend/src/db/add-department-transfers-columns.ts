import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function addDepartmentTransfersColumns() {
  console.log('🔄 Adding department transfers columns...');

  try {
    const dbPath = process.env.DATABASE_URL || './data/app.db';
    const sqlite = new Database(dbPath);

    // Check existing columns
    const tableInfo = sqlite.prepare("PRAGMA table_info(department_transfers)").all();
    const columns = tableInfo.map((col: any) => col.name);

    // Add priority column
    if (!columns.includes('priority')) {
      sqlite.exec("ALTER TABLE department_transfers ADD COLUMN priority TEXT DEFAULT 'normal'");
      sqlite.exec("UPDATE department_transfers SET priority = 'normal' WHERE priority IS NULL");
      console.log('✅ Added priority column');
    }

    // Add deadline column
    if (!columns.includes('deadline')) {
      sqlite.exec("ALTER TABLE department_transfers ADD COLUMN deadline TEXT");
      console.log('✅ Added deadline column');
    }

    // Add deadline_reminder_sent column
    if (!columns.includes('deadline_reminder_sent')) {
      sqlite.exec("ALTER TABLE department_transfers ADD COLUMN deadline_reminder_sent INTEGER DEFAULT 0");
      console.log('✅ Added deadline_reminder_sent column');
    }

    // Add cancelled_at column
    if (!columns.includes('cancelled_at')) {
      sqlite.exec("ALTER TABLE department_transfers ADD COLUMN cancelled_at TEXT");
      console.log('✅ Added cancelled_at column');
    }

    // Add cancelled_by column
    if (!columns.includes('cancelled_by')) {
      sqlite.exec("ALTER TABLE department_transfers ADD COLUMN cancelled_by INTEGER REFERENCES users(id)");
      console.log('✅ Added cancelled_by column');
    }

    // Add cancellation_reason column
    if (!columns.includes('cancellation_reason')) {
      sqlite.exec("ALTER TABLE department_transfers ADD COLUMN cancellation_reason TEXT");
      console.log('✅ Added cancellation_reason column');
    }

    // Create comments table if not exists
    const commentsTableExists = sqlite.prepare(`
      SELECT name FROM sqlite_master WHERE type='table' AND name='department_transfer_comments'
    `).get();

    if (!commentsTableExists) {
      sqlite.exec(`
        CREATE TABLE department_transfer_comments (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          transfer_id INTEGER NOT NULL REFERENCES department_transfers(id) ON DELETE CASCADE,
          user_id INTEGER NOT NULL REFERENCES users(id),
          comment TEXT NOT NULL,
          mentioned_user_ids TEXT,
          attachments TEXT,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT
        );
        
        CREATE INDEX idx_transfer_comments_transfer ON department_transfer_comments(transfer_id);
        CREATE INDEX idx_transfer_comments_user ON department_transfer_comments(user_id);
      `);
      console.log('✅ Created department_transfer_comments table');
    }

    // Add indexes
    try {
      sqlite.exec("CREATE INDEX IF NOT EXISTS idx_dept_transfers_priority ON department_transfers(priority)");
      sqlite.exec("CREATE INDEX IF NOT EXISTS idx_dept_transfers_deadline ON department_transfers(deadline)");
      console.log('✅ Added indexes');
    } catch (e) {
      // Indexes might already exist
    }

    console.log('✅ Department transfers columns migration completed successfully!');
    sqlite.close();
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

addDepartmentTransfersColumns();

