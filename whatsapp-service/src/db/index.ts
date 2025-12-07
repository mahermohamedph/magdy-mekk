import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema.js';
import { config } from '../config.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure data directory exists
const dbDir = path.dirname(config.databasePath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Create SQLite database connection
const sqlite = new Database(config.databasePath);

// Enable WAL mode for better concurrent access
sqlite.pragma('journal_mode = WAL');

// Create Drizzle instance
export const db = drizzle(sqlite, { schema });

// Initialize database
export function initDatabase() {
  try {
    const initSql = fs.readFileSync(path.join(__dirname, 'init.sql'), 'utf-8');
    sqlite.exec(initSql);
    console.log('✅ WhatsApp database initialized successfully');
  } catch (error) {
    console.error('❌ Failed to initialize WhatsApp database:', error);
    throw error;
  }
}

// Close database connection
export function closeDatabase() {
  sqlite.close();
  console.log('🔒 WhatsApp database connection closed');
}

// Export schema
export * from './schema.js';

