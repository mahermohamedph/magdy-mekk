import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.resolve('data/app.db');
const db = new Database(dbPath);

const roles = db.prepare("SELECT * FROM roles").all();
console.log('Roles:', roles);
