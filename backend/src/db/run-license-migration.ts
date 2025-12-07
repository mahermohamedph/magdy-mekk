import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runLicenseMigration() {
  console.log('🔄 Running License migration...');
  
  try {
    const dbPath = process.env.DATABASE_URL || './data/app.db';
    const sqlite = new Database(dbPath);
    
    // Read migration file
    const migrationPath = path.join(__dirname, './migrations/0006_create_license_table.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf-8');
    
    // Split by semicolon and execute each statement
    const statements = migrationSQL
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0);
    
    for (const statement of statements) {
      console.log(`Executing: ${statement.substring(0, 50)}...`);
      sqlite.exec(statement);
    }
    
    console.log('✅ License migration completed successfully!');
    sqlite.close();
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

runLicenseMigration();

