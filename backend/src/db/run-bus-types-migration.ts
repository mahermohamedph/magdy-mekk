import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigration() {
  console.log('🚌 Running bus types migration...\n');
  
  try {
    const dbPath = path.resolve(__dirname, '../../data/app.db');
    
    if (!fs.existsSync(dbPath)) {
      console.error('❌ Database not found at:', dbPath);
      process.exit(1);
    }
    
    const sqlite = new Database(dbPath);
    
    // Read migration file
    const migrationPath = path.join(__dirname, './migrations/0008_create_bus_types_tables.sql');
    
    if (!fs.existsSync(migrationPath)) {
      console.error('❌ Migration file not found at:', migrationPath);
      process.exit(1);
    }
    
    const migrationSQL = fs.readFileSync(migrationPath, 'utf-8');
    
    // Execute migration
    sqlite.exec(migrationSQL);
    
    console.log('✅ Bus types migration completed successfully!');
    console.log('   - bus_types table created');
    console.log('   - bus_layout_configs table created');
    console.log('   - bus_seat_details table created');
    console.log('   - Indexes created');
    
    sqlite.close();
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

runMigration();
