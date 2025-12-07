import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.resolve('data/app.db');
const db = new Database(dbPath);

const users = db.prepare("SELECT * FROM users").all();
console.log('Users:', users);
