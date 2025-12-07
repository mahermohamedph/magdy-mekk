import { db } from './index.js';
import { sql } from 'drizzle-orm';

export async function initAccountingTables() {
  try {
    console.log('🔨 Creating accounting tables...');
    
    // Create tables without foreign keys first
    await db.run(sql`
      CREATE TABLE IF NOT EXISTS general_ledger (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        entry_date TEXT NOT NULL,
        entry_number TEXT NOT NULL,
        journal_entry_id INTEGER,
        account_code TEXT NOT NULL,
        account_name TEXT NOT NULL,
        account_type TEXT NOT NULL,
        debit REAL,
        credit REAL,
        balance REAL DEFAULT 0,
        description TEXT,
        reference_type TEXT,
        reference_id INTEGER,
        reference_code TEXT,
        payment_method_id INTEGER,
        customer_id INTEGER,
        partner_id INTEGER,
        employee_id INTEGER,
        cost_center_id INTEGER,
        tax_id INTEGER,
        currency TEXT DEFAULT 'EGP',
        exchange_rate REAL DEFAULT 1,
        notes TEXT,
        is_reconciled INTEGER DEFAULT 0,
        reconciled_at TEXT,
        created_by INTEGER NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.run(sql`
      CREATE TABLE IF NOT EXISTS journal_entries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        entry_number TEXT NOT NULL UNIQUE,
        entry_date TEXT NOT NULL,
        entry_type TEXT NOT NULL,
        description TEXT NOT NULL,
        reference_type TEXT,
        reference_id INTEGER,
        reference_code TEXT,
        total_debit REAL NOT NULL,
        total_credit REAL NOT NULL,
        is_balanced INTEGER DEFAULT 1,
        is_posted INTEGER DEFAULT 0,
        posted_at TEXT,
        is_reversed INTEGER DEFAULT 0,
        reversed_at TEXT,
        reversal_entry_id INTEGER,
        created_by INTEGER NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.run(sql`
      CREATE TABLE IF NOT EXISTS journal_entry_lines (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        journal_entry_id INTEGER NOT NULL,
        line_number INTEGER NOT NULL,
        account_code TEXT NOT NULL,
        account_name TEXT NOT NULL,
        account_type TEXT NOT NULL,
        debit REAL,
        credit REAL,
        description TEXT,
        cost_center_id INTEGER,
        tax_id INTEGER,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.run(sql`
      CREATE TABLE IF NOT EXISTS chart_of_accounts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        account_code TEXT NOT NULL UNIQUE,
        account_name TEXT NOT NULL,
        account_name_en TEXT,
        parent_account_code TEXT,
        level INTEGER NOT NULL,
        account_type TEXT NOT NULL,
        account_category TEXT NOT NULL,
        normal_balance TEXT NOT NULL,
        is_active INTEGER DEFAULT 1,
        is_parent INTEGER DEFAULT 0,
        can_post INTEGER DEFAULT 1,
        opening_balance REAL DEFAULT 0,
        current_balance REAL DEFAULT 0,
        year_to_date REAL DEFAULT 0,
        description TEXT,
        notes TEXT,
        created_by INTEGER NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.run(sql`
      CREATE TABLE IF NOT EXISTS bank_statements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        statement_number TEXT NOT NULL UNIQUE,
        payment_method_id INTEGER NOT NULL,
        payment_method_name TEXT NOT NULL,
        statement_date TEXT NOT NULL,
        period_from TEXT NOT NULL,
        period_to TEXT NOT NULL,
        opening_balance REAL NOT NULL,
        closing_balance REAL NOT NULL,
        total_deposits REAL DEFAULT 0,
        total_withdrawals REAL DEFAULT 0,
        total_fees REAL DEFAULT 0,
        reconciled_balance REAL DEFAULT 0,
        unreconciled_items INTEGER DEFAULT 0,
        is_reconciled INTEGER DEFAULT 0,
        reconciled_at TEXT,
        reconciled_by INTEGER,
        notes TEXT,
        created_by INTEGER NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.run(sql`
      CREATE TABLE IF NOT EXISTS bank_statement_lines (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        statement_id INTEGER NOT NULL,
        line_number INTEGER NOT NULL,
        transaction_date TEXT NOT NULL,
        value_date TEXT,
        description TEXT NOT NULL,
        reference TEXT,
        debit REAL,
        credit REAL,
        balance REAL,
        transaction_type TEXT,
        is_matched INTEGER DEFAULT 0,
        matched_transaction_id INTEGER,
        matched_at TEXT,
        notes TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.run(sql`
      CREATE TABLE IF NOT EXISTS cash_flow (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        flow_date TEXT NOT NULL,
        flow_type TEXT NOT NULL,
        category TEXT NOT NULL,
        subcategory TEXT,
        description TEXT NOT NULL,
        reference_type TEXT,
        reference_id INTEGER,
        reference_code TEXT,
        amount REAL NOT NULL,
        payment_method_id INTEGER,
        payment_method_name TEXT,
        running_balance REAL DEFAULT 0,
        is_forecast INTEGER DEFAULT 0,
        forecast_confidence REAL,
        notes TEXT,
        created_by INTEGER NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.run(sql`
      CREATE TABLE IF NOT EXISTS financial_reports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        report_number TEXT NOT NULL UNIQUE,
        report_type TEXT NOT NULL,
        report_name TEXT NOT NULL,
        period_from TEXT NOT NULL,
        period_to TEXT NOT NULL,
        report_data TEXT NOT NULL,
        total_assets REAL,
        total_liabilities REAL,
        total_equity REAL,
        net_income REAL,
        gross_profit REAL,
        operating_profit REAL,
        generated_by INTEGER NOT NULL,
        generated_at TEXT DEFAULT CURRENT_TIMESTAMP,
        notes TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.run(sql`
      CREATE TABLE IF NOT EXISTS financial_audit_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        action_type TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id INTEGER NOT NULL,
        old_values TEXT,
        new_values TEXT,
        changes TEXT,
        user_id INTEGER NOT NULL,
        user_name TEXT,
        ip_address TEXT,
        user_agent TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.run(sql`
      CREATE TABLE IF NOT EXISTS budgets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        budget_number TEXT NOT NULL UNIQUE,
        budget_name TEXT NOT NULL,
        budget_type TEXT NOT NULL,
        fiscal_year INTEGER NOT NULL,
        period_from TEXT NOT NULL,
        period_to TEXT NOT NULL,
        total_amount REAL NOT NULL,
        allocated_amount REAL DEFAULT 0,
        spent_amount REAL DEFAULT 0,
        remaining_amount REAL DEFAULT 0,
        is_active INTEGER DEFAULT 1,
        approved_by INTEGER,
        approved_at TEXT,
        notes TEXT,
        created_by INTEGER NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.run(sql`
      CREATE TABLE IF NOT EXISTS budget_lines (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        budget_id INTEGER NOT NULL,
        line_number INTEGER NOT NULL,
        account_code TEXT NOT NULL,
        account_name TEXT NOT NULL,
        allocated_amount REAL NOT NULL,
        spent_amount REAL DEFAULT 0,
        committed_amount REAL DEFAULT 0,
        available_amount REAL DEFAULT 0,
        variance REAL DEFAULT 0,
        notes TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.run(sql`
      CREATE TABLE IF NOT EXISTS cost_centers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        center_code TEXT NOT NULL UNIQUE,
        center_name TEXT NOT NULL,
        center_type TEXT NOT NULL,
        parent_center_id INTEGER,
        manager_id INTEGER,
        is_active INTEGER DEFAULT 1,
        budget_amount REAL DEFAULT 0,
        spent_amount REAL DEFAULT 0,
        description TEXT,
        created_by INTEGER NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.run(sql`
      CREATE TABLE IF NOT EXISTS taxes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tax_code TEXT NOT NULL UNIQUE,
        tax_name TEXT NOT NULL,
        tax_type TEXT NOT NULL,
        tax_rate REAL NOT NULL,
        is_compound INTEGER DEFAULT 0,
        is_active INTEGER DEFAULT 1,
        applies_to TEXT,
        account_code TEXT,
        description TEXT,
        created_by INTEGER NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create indexes
    await db.run(sql`CREATE INDEX IF NOT EXISTS idx_general_ledger_date ON general_ledger(entry_date)`);
    await db.run(sql`CREATE INDEX IF NOT EXISTS idx_journal_entries_date ON journal_entries(entry_date)`);
    await db.run(sql`CREATE INDEX IF NOT EXISTS idx_chart_of_accounts_code ON chart_of_accounts(account_code)`);
    await db.run(sql`CREATE INDEX IF NOT EXISTS idx_bank_statements_date ON bank_statements(statement_date)`);
    await db.run(sql`CREATE INDEX IF NOT EXISTS idx_financial_reports_type ON financial_reports(report_type)`);
    await db.run(sql`CREATE INDEX IF NOT EXISTS idx_budgets_year ON budgets(fiscal_year)`);
    await db.run(sql`CREATE INDEX IF NOT EXISTS idx_cost_centers_code ON cost_centers(center_code)`);
    await db.run(sql`CREATE INDEX IF NOT EXISTS idx_taxes_code ON taxes(tax_code)`);

    console.log('✅ Accounting tables created successfully!');
    
    // Insert default chart of accounts
    await initDefaultAccounts();
    
  } catch (error) {
    console.error('❌ Error creating accounting tables:', error);
    throw error;
  }
}

async function initDefaultAccounts() {
  try {
    // Check if accounts already exist
    const existingAccounts = await db.get(sql`SELECT COUNT(*) as count FROM chart_of_accounts`);
    if ((existingAccounts as any)?.count > 0) {
      console.log('✅ Chart of accounts already initialized');
      return;
    }

    console.log('📊 Initializing default chart of accounts...');
    
    // Assets
    await db.run(sql`
      INSERT INTO chart_of_accounts (account_code, account_name, account_name_en, level, account_type, account_category, normal_balance, created_by)
      VALUES 
        ('1000', 'الأصول', 'Assets', 1, 'asset', 'main', 'debit', 1),
        ('1100', 'الأصول المتداولة', 'Current Assets', 2, 'asset', 'current', 'debit', 1),
        ('1110', 'النقدية', 'Cash', 3, 'asset', 'cash', 'debit', 1),
        ('1120', 'البنوك', 'Banks', 3, 'asset', 'bank', 'debit', 1),
        ('1130', 'العملاء', 'Accounts Receivable', 3, 'asset', 'receivable', 'debit', 1),
        ('1140', 'المخزون', 'Inventory', 3, 'asset', 'inventory', 'debit', 1)
    `);

    // Liabilities
    await db.run(sql`
      INSERT INTO chart_of_accounts (account_code, account_name, account_name_en, level, account_type, account_category, normal_balance, created_by)
      VALUES 
        ('2000', 'الالتزامات', 'Liabilities', 1, 'liability', 'main', 'credit', 1),
        ('2100', 'الالتزامات المتداولة', 'Current Liabilities', 2, 'liability', 'current', 'credit', 1),
        ('2110', 'الموردون', 'Accounts Payable', 3, 'liability', 'payable', 'credit', 1),
        ('2120', 'مصروفات مستحقة', 'Accrued Expenses', 3, 'liability', 'accrued', 'credit', 1)
    `);

    // Equity
    await db.run(sql`
      INSERT INTO chart_of_accounts (account_code, account_name, account_name_en, level, account_type, account_category, normal_balance, created_by)
      VALUES 
        ('3000', 'حقوق الملكية', 'Equity', 1, 'equity', 'main', 'credit', 1),
        ('3100', 'رأس المال', 'Capital', 2, 'equity', 'capital', 'credit', 1),
        ('3200', 'الأرباح المحتجزة', 'Retained Earnings', 2, 'equity', 'retained', 'credit', 1)
    `);

    // Revenue
    await db.run(sql`
      INSERT INTO chart_of_accounts (account_code, account_name, account_name_en, level, account_type, account_category, normal_balance, created_by)
      VALUES 
        ('4000', 'الإيرادات', 'Revenue', 1, 'revenue', 'main', 'credit', 1),
        ('4100', 'إيرادات الحجوزات', 'Booking Revenue', 2, 'revenue', 'booking', 'credit', 1),
        ('4200', 'إيرادات العمولات', 'Commission Revenue', 2, 'revenue', 'commission', 'credit', 1)
    `);

    // Expenses
    await db.run(sql`
      INSERT INTO chart_of_accounts (account_code, account_name, account_name_en, level, account_type, account_category, normal_balance, created_by)
      VALUES 
        ('5000', 'المصروفات', 'Expenses', 1, 'expense', 'main', 'debit', 1),
        ('5100', 'مصروفات التشغيل', 'Operating Expenses', 2, 'expense', 'operating', 'debit', 1),
        ('5110', 'الرواتب', 'Salaries', 3, 'expense', 'salary', 'debit', 1),
        ('5120', 'الإيجار', 'Rent', 3, 'expense', 'rent', 'debit', 1),
        ('5130', 'المرافق', 'Utilities', 3, 'expense', 'utility', 'debit', 1),
        ('5200', 'مصروفات النقل', 'Transportation Expenses', 2, 'expense', 'transport', 'debit', 1),
        ('5300', 'مصروفات التسويق', 'Marketing Expenses', 2, 'expense', 'marketing', 'debit', 1)
    `);

    console.log('✅ Default chart of accounts created successfully!');
    
  } catch (error) {
    console.error('❌ Error initializing default accounts:', error);
    throw error;
  }
}

// Run initialization
if (import.meta.url === `file://${process.argv[1]}`) {
  initAccountingTables()
    .then(() => {
      console.log('✅ All accounting tables initialized successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Failed to initialize accounting tables:', error);
      process.exit(1);
    });
}
