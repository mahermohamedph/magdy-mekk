import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.resolve('data/app.db');
const db = new Database(dbPath);

console.log('Adding document_number to company_transactions...');

try {
    // Check if column exists
    const tableInfo = db.prepare("PRAGMA table_info(company_transactions)").all() as any[];
    const hasColumn = tableInfo.some(c => c.name === 'document_number');

    if (!hasColumn) {
        db.exec("ALTER TABLE company_transactions ADD COLUMN document_number TEXT");
        console.log('Column document_number added successfully.');
    } else {
        console.log('Column document_number already exists.');
    }
} catch (error) {
    console.error('Migration failed:', error);
}
