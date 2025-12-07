import Database from 'better-sqlite3';
import path from 'path';

const dbPath = process.env.DATABASE_URL || path.join(process.cwd(), 'data', 'app.db');
const db = new Database(dbPath);

console.log('📂 Database path:', dbPath);
console.log('\n🔧 Creating Sales System tables...\n');

try {
  // Create lead_assignments table
  db.exec(`
    CREATE TABLE IF NOT EXISTS lead_assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id INTEGER NOT NULL,
      sales_user_id INTEGER NOT NULL,
      assigned_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      assigned_by INTEGER,
      
      call_status TEXT NOT NULL DEFAULT 'pending',
      call_outcome TEXT,
      call_date TEXT,
      call_notes TEXT,
      
      booking_id INTEGER,
      booked_at TEXT,
      
      next_action_date TEXT,
      next_action_time TEXT,
      next_action_type TEXT,
      
      status TEXT NOT NULL DEFAULT 'active',
      completed_at TEXT,
      
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT,
      
      FOREIGN KEY (lead_id) REFERENCES leads(id),
      FOREIGN KEY (sales_user_id) REFERENCES users(id),
      FOREIGN KEY (booking_id) REFERENCES bookings(id)
    );
  `);
  console.log('✅ Created lead_assignments table');

  // Create sales_daily_stats table
  db.exec(`
    CREATE TABLE IF NOT EXISTS sales_daily_stats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sales_user_id INTEGER NOT NULL,
      stats_date TEXT NOT NULL,
      
      leads_pulled INTEGER NOT NULL DEFAULT 0,
      calls_made INTEGER NOT NULL DEFAULT 0,
      calls_answered INTEGER NOT NULL DEFAULT 0,
      calls_no_answer INTEGER NOT NULL DEFAULT 0,
      
      bookings_created INTEGER NOT NULL DEFAULT 0,
      will_visit_office INTEGER NOT NULL DEFAULT 0,
      call_later INTEGER NOT NULL DEFAULT 0,
      not_interested INTEGER NOT NULL DEFAULT 0,
      
      total_revenue INTEGER NOT NULL DEFAULT 0,
      
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT,
      
      FOREIGN KEY (sales_user_id) REFERENCES users(id),
      UNIQUE(sales_user_id, stats_date)
    );
  `);
  console.log('✅ Created sales_daily_stats table');

  // Create index for faster queries
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_lead_assignments_lead_id ON lead_assignments(lead_id);
    CREATE INDEX IF NOT EXISTS idx_lead_assignments_sales_user_id ON lead_assignments(sales_user_id);
    CREATE INDEX IF NOT EXISTS idx_lead_assignments_status ON lead_assignments(status);
    CREATE INDEX IF NOT EXISTS idx_sales_daily_stats_user_date ON sales_daily_stats(sales_user_id, stats_date);
  `);
  console.log('✅ Created indexes');

  // Verify tables
  const tables = db.prepare(`
    SELECT name FROM sqlite_master 
    WHERE type='table' AND name IN ('lead_assignments', 'sales_daily_stats')
  `).all();
  
  console.log('\n📋 Created tables:', tables.map((t: any) => t.name));
  console.log('\n🎉 Sales System tables created successfully!');
  
} catch (error) {
  console.error('❌ Error creating tables:', error);
} finally {
  db.close();
}
