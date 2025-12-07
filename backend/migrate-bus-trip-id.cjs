const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'data', 'app.db');
const db = new Database(dbPath);

console.log('🔧 Adding bus_trip_id to bookings table...\n');

try {
  // Check if column already exists
  const tableInfo = db.prepare('PRAGMA table_info(bookings)').all();
  const hasBusTripId = tableInfo.some(col => col.name === 'bus_trip_id');
  
  if (hasBusTripId) {
    console.log('✅ Column bus_trip_id already exists!');
  } else {
    // Add the column
    db.prepare('ALTER TABLE bookings ADD COLUMN bus_trip_id INTEGER REFERENCES bus_trips(id)').run();
    console.log('✅ Added bus_trip_id column');
    
    // Create index
    db.prepare('CREATE INDEX IF NOT EXISTS idx_bookings_bus_trip_id ON bookings(bus_trip_id)').run();
    console.log('✅ Created index on bus_trip_id');
  }
  
  console.log('\n✅ Migration completed successfully!');
} catch (error) {
  console.error('❌ Migration failed:', error.message);
  process.exit(1);
}

db.close();








