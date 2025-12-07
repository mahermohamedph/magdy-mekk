import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const dbPath = join(__dirname, 'data', 'app.db');

const db = new Database(dbPath);

console.log('Checking for follow-up tables...');

const followUps = db.prepare(`
  SELECT name FROM sqlite_master 
  WHERE type='table' AND (name = 'lead_follow_ups' OR name = 'follow_ups')
`).all();

console.log('Found:', JSON.stringify(followUps, null, 2));

db.close();


