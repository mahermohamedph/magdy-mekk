import { db } from '../src/db/index.js';
import { sql } from 'drizzle-orm';

async function checkColumn() {
    try {
        const result = await db.get(sql`
            SELECT count(*) as count 
            FROM pragma_table_info('company_transactions') 
            WHERE name = 'document_number'
        `);
        console.log('Column check result:', result);
    } catch (error) {
        console.error('Check failed:', error);
    }
}

checkColumn();
