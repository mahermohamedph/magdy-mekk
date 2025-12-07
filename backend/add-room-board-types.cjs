const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'data', 'app.db');
const db = new Database(dbPath);

console.log('🔧 Adding room_type and board_type to bookings table...\n');

try {
  // Check if columns already exist
  const tableInfo = db.prepare('PRAGMA table_info(bookings)').all();
  const hasRoomType = tableInfo.some(col => col.name === 'room_type');
  const hasBoardType = tableInfo.some(col => col.name === 'board_type');
  
  if (hasRoomType && hasBoardType) {
    console.log('✅ Columns room_type and board_type already exist!');
  } else {
    if (!hasRoomType) {
      db.prepare('ALTER TABLE bookings ADD COLUMN room_type TEXT').run();
      console.log('✅ Added room_type column');
    }
    
    if (!hasBoardType) {
      db.prepare('ALTER TABLE bookings ADD COLUMN board_type TEXT').run();
      console.log('✅ Added board_type column');
    }
  }
  
  console.log('\n✅ Migration completed successfully!');
} catch (error) {
  console.error('❌ Migration failed:', error.message);
  process.exit(1);
}

db.close();








