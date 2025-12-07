import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function checkPassengersColumn() {
  console.log('🔍 Checking passengers column in b2b_transport_bookings table...\n');
  
  try {
    const dbPath = path.resolve(__dirname, '../../data/app.db');
    
    if (!fs.existsSync(dbPath)) {
      console.error('❌ Database not found at:', dbPath);
      process.exit(1);
    }
    
    const sqlite = new Database(dbPath);
    
    // Check table structure
    const tableInfo = sqlite.prepare("PRAGMA table_info(b2b_transport_bookings)").all() as any[];
    
    console.log('📋 Table columns:');
    tableInfo.forEach((col: any) => {
      console.log(`   - ${col.name} (${col.type})`);
    });
    
    const hasPassengers = tableInfo.some((col: any) => col.name === 'passengers');
    
    if (hasPassengers) {
      console.log('\n✅ passengers column exists!');
    } else {
      console.log('\n❌ passengers column does NOT exist!');
      console.log('   Running migration...');
      
      // Run migration
      const migrationPath = path.join(__dirname, './migrations/0016_add_passengers_to_b2b_transport.sql');
      if (fs.existsSync(migrationPath)) {
        const migrationSQL = fs.readFileSync(migrationPath, 'utf-8');
        sqlite.exec(migrationSQL);
        console.log('✅ Migration executed successfully!');
      } else {
        console.error('❌ Migration file not found!');
      }
    }
    
    sqlite.close();
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

checkPassengersColumn();

