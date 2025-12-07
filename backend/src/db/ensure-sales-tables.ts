import { db } from './index.js';
import { sqlite } from './index.js';
import { ensureLeadActivitiesTable } from './ensure-lead-activities-table.js';

/**
 * Ensure sales system tables exist
 * التأكد من وجود جداول نظام المبيعات
 */
export function ensureSalesTables() {
  try {
    // Check if lead_assignments exists
    const leadAssignmentsCheck = sqlite.prepare(`
      SELECT name FROM sqlite_master 
      WHERE type='table' AND name='lead_assignments'
    `).get();

    if (!leadAssignmentsCheck) {
      console.log('📦 Creating lead_assignments table...');
      sqlite.exec(`
        CREATE TABLE IF NOT EXISTS lead_assignments (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          lead_id INTEGER NOT NULL,
          sales_user_id INTEGER NOT NULL,
          assigned_to INTEGER, -- Legacy column - may be required by old schema
          assigned_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          assigned_by INTEGER,
          call_status TEXT NOT NULL DEFAULT 'pending',
          call_outcome TEXT,
          call_date TEXT,
          call_notes TEXT,
          booking_id INTEGER,
          booked_at TEXT,
          next_action_date TEXT,
          next_action_time TEXT,
          next_action_type TEXT,
          status TEXT NOT NULL DEFAULT 'active',
          completed_at TEXT,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT,
          FOREIGN KEY (lead_id) REFERENCES leads(id),
          FOREIGN KEY (sales_user_id) REFERENCES users(id),
          FOREIGN KEY (assigned_to) REFERENCES users(id),
          FOREIGN KEY (booking_id) REFERENCES bookings(id)
        );
      `);
      console.log('✅ Created lead_assignments table');
    } else {
      console.log('✅ lead_assignments table already exists');
      
      // Check and add missing columns
      try {
        const columns = sqlite.prepare(`
          SELECT name FROM pragma_table_info('lead_assignments')
        `).all() as Array<{ name: string }>;
        
        const columnNames = columns.map(c => c.name);
        
        // Define all required columns with their types and defaults
        const requiredColumns = [
          { name: 'sales_user_id', type: 'INTEGER', defaultValue: '1', updateValue: '1' },
          { name: 'assigned_to', type: 'INTEGER', defaultValue: '1', updateValue: '1' }, // Legacy column
          { name: 'assigned_at', type: 'TEXT', defaultValue: "datetime('now')", updateValue: "datetime('now')" },
          { name: 'assigned_by', type: 'INTEGER', defaultValue: null, updateValue: null },
          { name: 'call_status', type: 'TEXT', defaultValue: "'pending'", updateValue: "'pending'" },
          { name: 'call_outcome', type: 'TEXT', defaultValue: null, updateValue: null },
          { name: 'call_date', type: 'TEXT', defaultValue: null, updateValue: null },
          { name: 'call_notes', type: 'TEXT', defaultValue: null, updateValue: null },
          { name: 'booking_id', type: 'INTEGER', defaultValue: null, updateValue: null },
          { name: 'booked_at', type: 'TEXT', defaultValue: null, updateValue: null },
          { name: 'next_action_date', type: 'TEXT', defaultValue: null, updateValue: null },
          { name: 'next_action_time', type: 'TEXT', defaultValue: null, updateValue: null },
          { name: 'next_action_type', type: 'TEXT', defaultValue: null, updateValue: null },
          { name: 'status', type: 'TEXT', defaultValue: "'active'", updateValue: "'active'" },
          { name: 'completed_at', type: 'TEXT', defaultValue: null, updateValue: null },
          { name: 'created_at', type: 'TEXT', defaultValue: "datetime('now')", updateValue: "datetime('now')" },
          { name: 'updated_at', type: 'TEXT', defaultValue: null, updateValue: null },
        ];
        
        // Add missing columns
        for (const col of requiredColumns) {
          if (!columnNames.includes(col.name)) {
            console.log(`📦 Adding missing ${col.name} column to lead_assignments...`);
            let alterSql = `ALTER TABLE lead_assignments ADD COLUMN ${col.name} ${col.type}`;
            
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
            if (col.updateValue && col.updateValue !== 'null') {
              try {
                if (col.type === 'INTEGER') {
                  sqlite.exec(`UPDATE lead_assignments SET ${col.name} = ${col.updateValue} WHERE ${col.name} IS NULL;`);
                } else if (col.updateValue.includes('datetime')) {
                  sqlite.exec(`UPDATE lead_assignments SET ${col.name} = datetime('now') WHERE ${col.name} IS NULL;`);
                } else if (col.updateValue.startsWith("'")) {
                  const textValue = col.updateValue.replace(/'/g, '');
                  sqlite.exec(`UPDATE lead_assignments SET ${col.name} = '${textValue}' WHERE ${col.name} IS NULL;`);
                }
              } catch (updateError: any) {
                console.warn(`⚠️ Could not update ${col.name}:`, updateError.message);
              }
            }
            console.log(`✅ Added ${col.name} column`);
          }
        }
      } catch (colError: any) {
        console.warn('⚠️ Could not check/add columns:', colError.message);
      }
    }

    // Check if sales_daily_stats exists
    const salesDailyStatsCheck = sqlite.prepare(`
      SELECT name FROM sqlite_master 
      WHERE type='table' AND name='sales_daily_stats'
    `).get();

    if (!salesDailyStatsCheck) {
      console.log('📦 Creating sales_daily_stats table...');
      sqlite.exec(`
        CREATE TABLE IF NOT EXISTS sales_daily_stats (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          sales_user_id INTEGER NOT NULL,
          stats_date TEXT NOT NULL,
          leads_pulled INTEGER NOT NULL DEFAULT 0,
          calls_made INTEGER NOT NULL DEFAULT 0,
          calls_answered INTEGER NOT NULL DEFAULT 0,
          calls_no_answer INTEGER NOT NULL DEFAULT 0,
          bookings_created INTEGER NOT NULL DEFAULT 0,
          will_visit_office INTEGER NOT NULL DEFAULT 0,
          call_later INTEGER NOT NULL DEFAULT 0,
          not_interested INTEGER NOT NULL DEFAULT 0,
          total_revenue INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT,
          FOREIGN KEY (sales_user_id) REFERENCES users(id),
          UNIQUE(sales_user_id, stats_date)
        );
      `);
      console.log('✅ Created sales_daily_stats table');
    } else {
      console.log('✅ sales_daily_stats table already exists');
    }

    // Ensure lead_activities table exists
    ensureLeadActivitiesTable();

    // Check and add missing columns to leads table
    try {
      const leadsTableCheck = sqlite.prepare(`
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name='leads'
      `).get();
      
      if (leadsTableCheck) {
        const leadsColumns = sqlite.prepare(`
          SELECT name FROM pragma_table_info('leads')
        `).all() as Array<{ name: string }>;
        
        const leadsColumnNames = leadsColumns.map(c => c.name);
        
        // Check if old 'phone' column exists - handle both phone and phone1
        if (leadsColumnNames.includes('phone') && !leadsColumnNames.includes('phone1')) {
          console.log('📦 Found old phone column, adding phone1 and copying data...');
          try {
            sqlite.exec(`ALTER TABLE leads ADD COLUMN phone1 TEXT NOT NULL DEFAULT '';`);
            sqlite.exec(`UPDATE leads SET phone1 = phone WHERE phone IS NOT NULL AND phone1 IS NULL;`);
            console.log('✅ Copied phone to phone1');
          } catch (renameError: any) {
            console.warn('⚠️ Could not copy phone to phone1:', renameError.message);
          }
        }
        
        // Also ensure phone column exists if it's required by some old code
        if (!leadsColumnNames.includes('phone') && leadsColumnNames.includes('phone1')) {
          console.log('📦 Adding phone column as alias for phone1...');
          try {
            sqlite.exec(`ALTER TABLE leads ADD COLUMN phone TEXT NOT NULL DEFAULT '';`);
            sqlite.exec(`UPDATE leads SET phone = phone1 WHERE phone1 IS NOT NULL AND phone IS NULL;`);
            console.log('✅ Added phone column');
          } catch (addError: any) {
            console.warn('⚠️ Could not add phone column:', addError.message);
          }
        }
        
        // Define all required columns for leads table
        const requiredLeadsColumns = [
          { name: 'lead_code', type: 'TEXT', defaultValue: null, notNull: true },
          { name: 'customer_id', type: 'INTEGER', defaultValue: null },
          { name: 'name', type: 'TEXT', defaultValue: null, notNull: true },
          { name: 'phone1', type: 'TEXT', defaultValue: null, notNull: true },
          { name: 'phone2', type: 'TEXT', defaultValue: null },
          { name: 'email', type: 'TEXT', defaultValue: null },
          { name: 'address', type: 'TEXT', defaultValue: null },
          { name: 'source', type: 'TEXT', defaultValue: null },
          { name: 'status', type: 'TEXT', defaultValue: "'new'", notNull: true },
          { name: 'priority', type: 'TEXT', defaultValue: "'medium'" },
          { name: 'assigned_to', type: 'INTEGER', defaultValue: null },
          { name: 'assigned_by', type: 'INTEGER', defaultValue: null },
          { name: 'assigned_at', type: 'TEXT', defaultValue: null },
          { name: 'interested_in', type: 'TEXT', defaultValue: null },
          { name: 'budget', type: 'INTEGER', defaultValue: null },
          { name: 'estimated_value', type: 'INTEGER', defaultValue: null },
          { name: 'travel_date', type: 'TEXT', defaultValue: null },
          { name: 'number_of_people', type: 'INTEGER', defaultValue: null },
          { name: 'notes', type: 'TEXT', defaultValue: null },
          { name: 'last_contact_date', type: 'TEXT', defaultValue: null },
          { name: 'next_follow_up_date', type: 'TEXT', defaultValue: null },
          { name: 'next_follow_up_time', type: 'TEXT', defaultValue: null },
          { name: 'converted_to_customer_id', type: 'INTEGER', defaultValue: null },
          { name: 'converted_at', type: 'TEXT', defaultValue: null },
          { name: 'converted_by', type: 'INTEGER', defaultValue: null },
          { name: 'lost_reason', type: 'TEXT', defaultValue: null },
          { name: 'lost_at', type: 'TEXT', defaultValue: null },
          { name: 'lost_by', type: 'INTEGER', defaultValue: null },
          { name: 'created_at', type: 'TEXT', defaultValue: "datetime('now')", notNull: true },
          { name: 'updated_at', type: 'TEXT', defaultValue: null },
          { name: 'created_by', type: 'INTEGER', defaultValue: null },
        ];
        
        // Add missing columns
        for (const col of requiredLeadsColumns) {
          if (!leadsColumnNames.includes(col.name)) {
            console.log(`📦 Adding missing ${col.name} column to leads...`);
            let alterSql = `ALTER TABLE leads ADD COLUMN ${col.name} ${col.type}`;
            
            if (col.defaultValue) {
              if (col.defaultValue.includes('datetime')) {
                alterSql += ` DEFAULT (datetime('now'))`;
              } else if (col.defaultValue.startsWith("'")) {
                alterSql += ` DEFAULT ${col.defaultValue}`;
              } else if (col.defaultValue !== 'null') {
                alterSql += ` DEFAULT ${col.defaultValue}`;
              }
            }
            
            if (col.notNull && col.defaultValue) {
              // If NOT NULL and has default, SQLite will allow it
            }
            
            sqlite.exec(alterSql + ';');
            
            // Update existing rows if needed
            if (col.defaultValue && col.defaultValue !== 'null') {
              try {
                if (col.type === 'INTEGER') {
                  if (col.defaultValue !== 'null') {
                    sqlite.exec(`UPDATE leads SET ${col.name} = ${col.defaultValue} WHERE ${col.name} IS NULL;`);
                  }
                } else if (col.defaultValue.includes('datetime')) {
                  sqlite.exec(`UPDATE leads SET ${col.name} = datetime('now') WHERE ${col.name} IS NULL;`);
                } else if (col.defaultValue.startsWith("'")) {
                  const textValue = col.defaultValue.replace(/'/g, '');
                  sqlite.exec(`UPDATE leads SET ${col.name} = '${textValue}' WHERE ${col.name} IS NULL;`);
                }
              } catch (updateError: any) {
                console.warn(`⚠️ Could not update ${col.name}:`, updateError.message);
              }
            }
            console.log(`✅ Added ${col.name} column to leads`);
          }
        }
      } else {
        // If leads table doesn't exist, create it
        console.log('📦 Creating leads table...');
        sqlite.exec(`
          CREATE TABLE IF NOT EXISTS leads (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            lead_code TEXT NOT NULL,
            customer_id INTEGER,
            name TEXT NOT NULL,
            phone1 TEXT NOT NULL,
            phone2 TEXT,
            email TEXT,
            address TEXT,
            source TEXT,
            status TEXT NOT NULL DEFAULT 'new',
            priority TEXT DEFAULT 'medium',
            assigned_to INTEGER,
            assigned_by INTEGER,
            assigned_at TEXT,
            interested_in TEXT,
            budget INTEGER,
            estimated_value INTEGER,
            travel_date TEXT,
            number_of_people INTEGER,
            notes TEXT,
            last_contact_date TEXT,
            next_follow_up_date TEXT,
            next_follow_up_time TEXT,
            converted_to_customer_id INTEGER,
            converted_at TEXT,
            converted_by INTEGER,
            lost_reason TEXT,
            lost_at TEXT,
            lost_by INTEGER,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT,
            created_by INTEGER
          );
        `);
        console.log('✅ Created leads table');
      }
    } catch (leadsColError: any) {
      console.warn('⚠️ Could not check/add leads columns:', leadsColError.message);
    }

    // Create indexes (with error handling)
    try {
      sqlite.exec(`
        CREATE INDEX IF NOT EXISTS idx_lead_assignments_lead_id ON lead_assignments(lead_id);
        CREATE INDEX IF NOT EXISTS idx_lead_assignments_status ON lead_assignments(status);
      `);
      
      // Check if sales_user_id exists before creating index
      const salesUserIdCheck = sqlite.prepare(`
        SELECT name FROM pragma_table_info('lead_assignments') WHERE name='sales_user_id'
      `).get();
      
      if (salesUserIdCheck) {
        sqlite.exec(`CREATE INDEX IF NOT EXISTS idx_lead_assignments_sales_user_id ON lead_assignments(sales_user_id);`);
      }
      
      sqlite.exec(`CREATE INDEX IF NOT EXISTS idx_sales_daily_stats_user_date ON sales_daily_stats(sales_user_id, stats_date);`);
    } catch (indexError: any) {
      console.warn('⚠️ Could not create some indexes:', indexError.message);
    }

    console.log('✅ Sales system tables verified');
    return true;
  } catch (error: any) {
    console.error('❌ Error ensuring sales tables:', error);
    console.error('Error details:', error.message, error.stack);
    return false;
  }
}

