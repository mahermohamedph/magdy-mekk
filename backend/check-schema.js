import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const db = new Database(join(__dirname, 'data', 'app.db'));

console.log('\n' + '='.repeat(60));
console.log('📊 DATABASE SCHEMA CHECK');
console.log('='.repeat(60) + '\n');

const tables = ['users', 'customers', 'packages', 'bookings', 'payment_methods'];

tables.forEach(tableName => {
  console.log(`\n${'─'.repeat(60)}`);
  console.log(`📋 ${tableName.toUpperCase()}`);
  console.log('─'.repeat(60));
  
  try {
    const columns = db.prepare(`PRAGMA table_info(${tableName})`).all();
    
    console.log('Columns:');
    columns.forEach(col => {
      console.log(`  - ${col.name} (${col.type}${col.notnull ? ', NOT NULL' : ''}${col.pk ? ', PRIMARY KEY' : ''})`);
    });
  } catch (e) {
    console.log(`❌ Error: ${e.message}`);
  }
});

db.close();




