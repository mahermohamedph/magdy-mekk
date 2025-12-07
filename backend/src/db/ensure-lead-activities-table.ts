import { sqlite } from './index.js';

/**
 * Ensure lead_activities table exists
 */
export function ensureLeadActivitiesTable() {
  try {
    // Check if lead_activities exists
    const check = sqlite.prepare(`
      SELECT name FROM sqlite_master 
      WHERE type='table' AND name='lead_activities'
    `).get();

    if (!check) {
      console.log('📦 Creating lead_activities table...');
      sqlite.exec(`
        CREATE TABLE IF NOT EXISTS lead_activities (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          lead_id INTEGER NOT NULL,
          user_id INTEGER NOT NULL,
          type TEXT NOT NULL,
          title TEXT NOT NULL,
          description TEXT,
          call_duration INTEGER,
          call_outcome TEXT,
          previous_status TEXT,
          new_status TEXT,
          previous_assignee INTEGER,
          new_assignee INTEGER,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (lead_id) REFERENCES leads(id),
          FOREIGN KEY (user_id) REFERENCES users(id)
        );
      `);
      console.log('✅ Created lead_activities table');
    } else {
      console.log('✅ lead_activities table already exists');
      
      // Check and add missing columns
      try {
        const columns = sqlite.prepare(`
          SELECT name FROM pragma_table_info('lead_activities')
        `).all() as Array<{ name: string }>;
        
        const columnNames = columns.map(c => c.name);
        
        // Define all required columns
        const requiredColumns = [
          { name: 'lead_id', type: 'INTEGER', defaultValue: null, notNull: true },
          { name: 'user_id', type: 'INTEGER', defaultValue: null, notNull: true },
          { name: 'type', type: 'TEXT', defaultValue: null, notNull: true },
          { name: 'title', type: 'TEXT', defaultValue: null, notNull: true },
          { name: 'description', type: 'TEXT', defaultValue: null },
          { name: 'call_duration', type: 'INTEGER', defaultValue: null },
          { name: 'call_outcome', type: 'TEXT', defaultValue: null },
          { name: 'previous_status', type: 'TEXT', defaultValue: null },
          { name: 'new_status', type: 'TEXT', defaultValue: null },
          { name: 'previous_assignee', type: 'INTEGER', defaultValue: null },
          { name: 'new_assignee', type: 'INTEGER', defaultValue: null },
          { name: 'created_at', type: 'TEXT', defaultValue: "datetime('now')", notNull: true },
        ];
        
        // Add missing columns
        for (const col of requiredColumns) {
          if (!columnNames.includes(col.name)) {
            console.log(`📦 Adding missing ${col.name} column to lead_activities...`);
            let alterSql = `ALTER TABLE lead_activities ADD COLUMN ${col.name} ${col.type}`;
            
            if (col.defaultValue) {
              if (col.defaultValue.includes('datetime')) {
                alterSql += ` DEFAULT (datetime('now'))`;
              } else if (col.defaultValue.startsWith("'")) {
                alterSql += ` DEFAULT ${col.defaultValue}`;
              } else if (col.defaultValue !== 'null') {
                alterSql += ` DEFAULT ${col.defaultValue}`;
              }
            }
            
            sqlite.exec(alterSql + ';');
            
            // Update existing rows if needed
            if (col.defaultValue && col.defaultValue !== 'null' && col.notNull) {
              try {
                if (col.type === 'INTEGER' && col.defaultValue !== 'null') {
                  sqlite.exec(`UPDATE lead_activities SET ${col.name} = ${col.defaultValue} WHERE ${col.name} IS NULL;`);
                } else if (col.defaultValue.includes('datetime')) {
                  sqlite.exec(`UPDATE lead_activities SET ${col.name} = datetime('now') WHERE ${col.name} IS NULL;`);
                } else if (col.defaultValue.startsWith("'")) {
                  const textValue = col.defaultValue.replace(/'/g, '');
                  sqlite.exec(`UPDATE lead_activities SET ${col.name} = '${textValue}' WHERE ${col.name} IS NULL;`);
                }
              } catch (updateError: any) {
                console.warn(`⚠️ Could not update ${col.name}:`, updateError.message);
              }
            }
            console.log(`✅ Added ${col.name} column to lead_activities`);
          }
        }
        
        // Create indexes if they don't exist
        try {
          sqlite.exec(`
            CREATE INDEX IF NOT EXISTS idx_lead_activities_lead_id ON lead_activities(lead_id);
            CREATE INDEX IF NOT EXISTS idx_lead_activities_user_id ON lead_activities(user_id);
          `);
        } catch (indexError: any) {
          console.warn('⚠️ Could not create indexes:', indexError.message);
        }
      } catch (colError: any) {
        console.warn('⚠️ Could not check/add columns:', colError.message);
      }
    }

    return true;
  } catch (error: any) {
    console.error('❌ Error ensuring lead_activities table:', error);
    return false;
  }
}

