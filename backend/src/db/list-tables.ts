import Database from 'better-sqlite3';
import fs from 'fs';

try {
  const db = new Database('./data/app.db');
  const tables = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' ORDER BY name`).all();
  
  let output = 'Tables in database:\n';
  tables.forEach((t: any) => output += ` - ${t.name}\n`);
  output += `\nTotal: ${tables.length} tables\n`;
  
  fs.writeFileSync('tables-output.txt', output);
  console.log('Output written to tables-output.txt');
} catch (error) {
  console.error('Error:', error);
}
