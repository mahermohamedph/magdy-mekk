import Database from 'better-sqlite3';
import path from 'path';

const dbPath = process.env.DATABASE_URL || path.join(process.cwd(), 'data', 'app.db');
const db = new Database(dbPath);

console.log('📂 Database path:', dbPath);
console.log('\n🚀 Upgrading Flight System to Advanced Version...\n');

try {
    // ============================================
    // 1. Add new columns to flight_bookings
    // ============================================
    console.log('📊 Step 1: Adding new columns to flight_bookings...');

    const newColumns = [
        // Source & Type Information
        { name: 'booking_source', type: 'TEXT', default: "'direct'" },
        { name: 'source_details', type: 'TEXT' },
        { name: 'related_booking_id', type: 'INTEGER' },
        { name: 'booking_channel', type: 'TEXT', default: "'website'" },

        // Advanced Financial Details
        { name: 'supplier_cost', type: 'REAL', default: '0' },
        { name: 'agent_commission', type: 'REAL', default: '0' },
        { name: 'net_profit', type: 'REAL', default: '0' },
        { name: 'profit_percentage', type: 'REAL', default: '0' },

        // Airline Payment Information
        { name: 'airline_payment_status', type: 'TEXT', default: "'pending'" },
        { name: 'airline_paid_amount', type: 'REAL', default: '0' },
        { name: 'airline_remaining_amount', type: 'REAL', default: '0' },

        // Additional Information
        { name: 'agent_id', type: 'INTEGER' },
        { name: 'confirmation_number', type: 'TEXT' },
        { name: 'ticket_numbers', type: 'TEXT' },
    ];

    for (const col of newColumns) {
        try {
            const defaultClause = col.default ? `DEFAULT ${col.default}` : '';
            db.exec(`ALTER TABLE flight_bookings ADD COLUMN ${col.name} ${col.type} ${defaultClause}`);
            console.log(`  ✅ Added column: ${col.name}`);
        } catch (error: any) {
            if (error.message.includes('duplicate column name')) {
                console.log(`  ⚠️  Column ${col.name} already exists, skipping...`);
            } else {
                throw error;
            }
        }
    }

    // ============================================
    // 2. Create airline_settlements table
    // ============================================
    console.log('\n💰 Step 2: Creating airline_settlements table...');

    db.exec(`
    CREATE TABLE IF NOT EXISTS airline_settlements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      settlement_date TEXT NOT NULL,
      airline_id INTEGER NOT NULL REFERENCES airlines(id),
      
      -- Amounts
      total_amount REAL NOT NULL,
      settlement_type TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      
      -- Details
      included_bookings TEXT,
      reference_number TEXT,
      bank_transfer_details TEXT,
      
      -- Accounting Integration
      journal_entry_id INTEGER,
      treasury_transaction_id INTEGER,
      
      -- Audit
      notes TEXT,
      created_by INTEGER,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      approved_by INTEGER,
      approved_at TEXT,
      
      -- Status
      status TEXT NOT NULL DEFAULT 'pending'
    )
  `);
    console.log('  ✅ Created airline_settlements table');

    // ============================================
    // 3. Create airline_accounts table
    // ============================================
    console.log('\n🏦 Step 3: Creating airline_accounts table...');

    db.exec(`
    CREATE TABLE IF NOT EXISTS airline_accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      airline_id INTEGER NOT NULL UNIQUE REFERENCES airlines(id),
      
      -- Chart of Accounts Integration
      receivable_account_id INTEGER,
      payable_account_id INTEGER,
      revenue_account_id INTEGER,
      cost_account_id INTEGER,
      
      -- Settings
      auto_create_journal_entries INTEGER DEFAULT 1,
      require_approval_for_settlements INTEGER DEFAULT 1,
      alert_on_credit_limit INTEGER DEFAULT 1,
      settlement_cycle_days INTEGER DEFAULT 30,
      
      -- Created
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    )
  `);
    console.log('  ✅ Created airline_accounts table');

    // ============================================
    // 4. Create indexes for performance
    // ============================================
    console.log('\n📈 Step 4: Creating indexes...');

    const indexes = [
        'CREATE INDEX IF NOT EXISTS idx_bookings_source ON flight_bookings(booking_source)',
        'CREATE INDEX IF NOT EXISTS idx_bookings_channel ON flight_bookings(booking_channel)',
        'CREATE INDEX IF NOT EXISTS idx_bookings_airline_payment ON flight_bookings(airline_payment_status)',
        'CREATE INDEX IF NOT EXISTS idx_settlements_airline ON airline_settlements(airline_id)',
        'CREATE INDEX IF NOT EXISTS idx_settlements_date ON airline_settlements(settlement_date)',
        'CREATE INDEX IF NOT EXISTS idx_settlements_status ON airline_settlements(status)',
    ];

    for (const index of indexes) {
        db.exec(index);
    }
    console.log('  ✅ Created all indexes');

    // ============================================
    // 5. Verify tables
    // ============================================
    console.log('\n🔍 Step 5: Verifying tables...');

    const tables = db.prepare(`
    SELECT name FROM sqlite_master 
    WHERE type='table' AND (name LIKE '%flight%' OR name LIKE '%airline%')
    ORDER BY name
  `).all();

    console.log('\n📋 Flight System Tables:');
    tables.forEach((t: any) => console.log(`  - ${t.name}`));

    // ============================================
    // 6. Check new columns
    // ============================================
    console.log('\n✅ Step 6: Checking flight_bookings columns...');

    const columns = db.prepare(`PRAGMA table_info(flight_bookings)`).all();
    const newColumnNames = newColumns.map(c => c.name);
    const existingNewColumns = columns.filter((c: any) => newColumnNames.includes(c.name));

    console.log(`  ✅ ${existingNewColumns.length}/${newColumns.length} new columns added`);

    console.log('\n🎉 Database upgrade completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`  - Tables created: airline_settlements, airline_accounts`);
    console.log(`  - New columns added to flight_bookings: ${newColumns.length}`);
    console.log(`  - Indexes created: ${indexes.length}`);

    db.close();
    process.exit(0);
} catch (error) {
    console.error('\n❌ Error upgrading database:', error);
    db.close();
    process.exit(1);
}
