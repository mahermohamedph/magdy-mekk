/**
 * Fix Schema on VPS - Add missing columns to bookings table
 * Run this on the VPS to fix the database schema
 */

const Database = require('better-sqlite3');
const path = require('path');

const dbPath = process.env.DATABASE_URL || './data/app.db';

console.log('🔧 Fixing database schema on VPS...');
console.log('📁 Database:', dbPath);

try {
  const db = new Database(dbPath);
  
  // Check if columns exist
  const tableInfo = db.prepare("PRAGMA table_info(bookings)").all();
  const columnNames = tableInfo.map(col => col.name);
  
  console.log('\n📊 Current columns in bookings table:', columnNames);
  
  const columnsToAdd = [
    { name: 'bus_trip_id', sql: 'ALTER TABLE bookings ADD COLUMN bus_trip_id INTEGER REFERENCES bus_trips(id)' },
    { name: 'room_type', sql: 'ALTER TABLE bookings ADD COLUMN room_type TEXT' },
    { name: 'board_type', sql: 'ALTER TABLE bookings ADD COLUMN board_type TEXT' }
  ];
  
  console.log('\n🔍 Checking missing columns...\n');
  
  let addedCount = 0;
  
  for (const col of columnsToAdd) {
    if (!columnNames.includes(col.name)) {
      console.log(`❌ Missing: ${col.name}`);
      console.log(`   Adding...`);
      try {
        db.exec(col.sql);
        console.log(`   ✅ Added ${col.name}`);
        addedCount++;
      } catch (err) {
        console.error(`   ⚠️ Error adding ${col.name}:`, err.message);
      }
    } else {
      console.log(`✅ Exists: ${col.name}`);
    }
  }
  
  // Create index if it doesn't exist
  try {
    db.exec('CREATE INDEX IF NOT EXISTS idx_bookings_bus_trip_id ON bookings(bus_trip_id)');
    console.log('\n✅ Index created: idx_bookings_bus_trip_id');
  } catch (err) {
    console.log('\n⚠️ Index already exists or error:', err.message);
  }
  
  db.close();
  
  console.log('\n========================================');
  console.log('✅ Schema fix completed!');
  console.log(`   Added ${addedCount} new columns`);
  console.log('========================================');
  console.log('\n🔄 Now restart the server with: pnpm run dev');
  
} catch (error) {
  console.error('\n❌ Error:', error);
  process.exit(1);
}







