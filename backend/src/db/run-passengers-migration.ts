import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runPassengersMigration() {
  console.log('🔄 Running passengers migration...\n');
  
  try {
    const dbPath = path.resolve(__dirname, '../../data/app.db');
    
    if (!fs.existsSync(dbPath)) {
      console.error('❌ Database not found at:', dbPath);
      process.exit(1);
    }
    
    const sqlite = new Database(dbPath);
    
    // Check if column already exists
    const tableInfo = sqlite.prepare("PRAGMA table_info(b2b_transport_bookings)").all() as any[];
    const hasPassengers = tableInfo.some((col: any) => col.name === 'passengers');
    
    if (hasPassengers) {
      console.log('✅ passengers column already exists');
      sqlite.close();
      return;
    }
    
    // Read migration file
    const migrationPath = path.join(__dirname, './migrations/0016_add_passengers_to_b2b_transport.sql');
    
    if (!fs.existsSync(migrationPath)) {
      console.error('❌ Migration file not found at:', migrationPath);
      sqlite.close();
      process.exit(1);
    }
    
    const migrationSQL = fs.readFileSync(migrationPath, 'utf-8');
    
    // Execute migration
    sqlite.exec(migrationSQL);
    
    console.log('✅ Passengers migration completed successfully!');
    console.log('   - passengers column added to b2b_transport_bookings table');
    
    sqlite.close();
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

runPassengersMigration();

