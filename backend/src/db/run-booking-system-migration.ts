import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Connect to database
const dbPath = process.env.DATABASE_URL || path.join(process.cwd(), 'data', 'app.db');
console.log('📂 Database path:', dbPath);

const db = new Database(dbPath);

try {
  // Check if column already exists
  const tableInfo = db.prepare("PRAGMA table_info(bus_seat_reservations)").all();
  const hasBookingSystem = tableInfo.some((col: any) => col.name === 'booking_system');
  
  if (hasBookingSystem) {
    console.log('✅ booking_system column already exists');
  } else {
    // Read and execute migration
    const migrationPath = join(__dirname, 'migrations', '0009_add_booking_system_column.sql');
    const migration = fs.readFileSync(migrationPath, 'utf8');
    
    // Execute each statement separately
    const statements = migration.split(';').filter(s => s.trim());
    
    for (const statement of statements) {
      if (statement.trim()) {
        db.exec(statement);
        console.log('✅ Executed:', statement.substring(0, 50) + '...');
      }
    }
    
    console.log('🎉 Migration completed successfully!');
  }
} catch (error) {
  console.error('❌ Migration failed:', error);
} finally {
  db.close();
}
