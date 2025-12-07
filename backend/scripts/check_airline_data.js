import Database from 'better-sqlite3';
import { resolve } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const dbPath = resolve(__dirname, '../data/app.db');
const db = new Database(dbPath);

console.log('\n📊 Current Airline Transactions:\n');

const transactions = db.prepare(`
  SELECT 
    at.*,
    a.name_ar as airline_name
  FROM airline_transactions at
  LEFT JOIN airlines a ON at.airline_id = a.id
  ORDER BY at.id DESC
  LIMIT 10
`).all();

console.table(transactions);

console.log('\n💰 Current Airline Balances:\n');

const airlines = db.prepare(`
  SELECT 
    id,
    name_ar,
    total_debit,
    total_credit,
    current_balance
  FROM airlines
  WHERE total_debit > 0 OR total_credit > 0
`).all();

console.table(airlines);

db.close();
