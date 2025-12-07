import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// دفتر الأستاذ العام - General Ledger
export const generalLedger = sqliteTable('general_ledger', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  entryCode: text('entry_code').notNull().unique(), // GL-2024-0001
  entryDate: text('entry_date').notNull(),
  entryType: text('entry_type').notNull(), // journal, payment, receipt, transfer
  
  // Account Details
  accountType: text('account_type').notNull(), // asset, liability, equity, revenue, expense
  accountCategory: text('account_category').notNull(), // cash, bank, receivable, payable, etc
  accountName: text('account_name').notNull(),
  accountCode: text('account_code').notNull(),
  
  // Transaction Details
  debit: real('debit').default(0),
  credit: real('credit').default(0),
  balance: real('balance').notNull(),
  
  // Reference Details
  referenceType: text('reference_type'), // booking, payment, expense, commission, etc
  referenceId: integer('reference_id'),
  referenceCode: text('reference_code'),
  
  // Description
  description: text('description').notNull(),
  notes: text('notes'),
  
  // Tracking
  paymentMethodId: integer('payment_method_id'),
  customerId: integer('customer_id'),
  partnerId: integer('partner_id'),
  employeeId: integer('employee_id'),
  
  // Status
  status: text('status').default('posted'), // draft, posted, void
  isReconciled: integer('is_reconciled').default(0),
  reconciledDate: text('reconciled_date'),
  reconciledBy: integer('reconciled_by'),
  
  // Audit
  createdBy: integer('created_by'),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
  updatedBy: integer('updated_by'),
  updatedAt: text('updated_at'),
});

// دفتر اليومية - Journal Entries
export const journalEntries = sqliteTable('journal_entries', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  journalCode: text('journal_code').notNull().unique(), // JE-2024-0001
  entryDate: text('entry_date').notNull(),
  
  // Entry Type
  journalType: text('journal_type').notNull(), // general, sales, purchase, cash, bank
  
  // Totals
  totalDebit: real('total_debit').notNull(),
  totalCredit: real('total_credit').notNull(),
  
  // Description
  description: text('description').notNull(),
  notes: text('notes'),
  
  // Reference
  referenceNumber: text('reference_number'),
  attachments: text('attachments'), // JSON array of file paths
  
  // Status
  status: text('status').default('draft'), // draft, posted, approved, void
  approvedBy: integer('approved_by'),
  approvedAt: text('approved_at'),
  
  // Period
  fiscalYear: integer('fiscal_year').notNull(),
  fiscalMonth: integer('fiscal_month').notNull(),
  
  // Audit
  createdBy: integer('created_by'),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
  updatedBy: integer('updated_by'),
  updatedAt: text('updated_at'),
});

// تفاصيل دفتر اليومية - Journal Entry Lines
export const journalEntryLines = sqliteTable('journal_entry_lines', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  journalEntryId: integer('journal_entry_id').notNull(),
  
  // Account
  accountCode: text('account_code').notNull(),
  accountName: text('account_name').notNull(),
  
  // Amounts
  debit: real('debit').default(0),
  credit: real('credit').default(0),
  
  // Description
  description: text('description'),
  
  // Cost Center
  costCenter: text('cost_center'),
  project: text('project'),
  
  // Reference
  referenceType: text('reference_type'),
  referenceId: integer('reference_id'),
  
  // Order
  lineNumber: integer('line_number').notNull(),
});

// دليل الحسابات - Chart of Accounts
export const chartOfAccounts = sqliteTable('chart_of_accounts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  accountCode: text('account_code').notNull().unique(),
  accountName: text('account_name').notNull(),
  accountNameEn: text('account_name_en'),
  
  // Hierarchy
  parentAccountCode: text('parent_account_code'),
  level: integer('level').notNull(), // 1=Main, 2=Sub, 3=Detail
  
  // Classification
  accountType: text('account_type').notNull(), // asset, liability, equity, revenue, expense
  accountCategory: text('account_category').notNull(),
  accountSubCategory: text('account_sub_category'),
  
  // Nature
  normalBalance: text('normal_balance').notNull(), // debit, credit
  isActive: integer('is_active').default(1),
  isSystemAccount: integer('is_system_account').default(0),
  
  // Settings
  allowDirectPosting: integer('allow_direct_posting').default(1),
  requireCostCenter: integer('require_cost_center').default(0),
  requireProject: integer('require_project').default(0),
  
  // Balance
  openingBalance: real('opening_balance').default(0),
  currentBalance: real('current_balance').default(0),
  
  // Description
  description: text('description'),
  notes: text('notes'),
  
  // Audit
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

// كشوف الحسابات البنكية - Bank Statements
export const bankStatements = sqliteTable('bank_statements', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  statementCode: text('statement_code').notNull().unique(),
  
  // Bank Account
  paymentMethodId: integer('payment_method_id').notNull(),
  bankName: text('bank_name').notNull(),
  accountNumber: text('account_number').notNull(),
  
  // Period
  statementDate: text('statement_date').notNull(),
  fromDate: text('from_date').notNull(),
  toDate: text('to_date').notNull(),
  
  // Balances
  openingBalance: real('opening_balance').notNull(),
  closingBalance: real('closing_balance').notNull(),
  
  // Totals
  totalDeposits: real('total_deposits').notNull(),
  totalWithdrawals: real('total_withdrawals').notNull(),
  totalFees: real('total_fees').default(0),
  
  // Reconciliation
  isReconciled: integer('is_reconciled').default(0),
  reconciledDate: text('reconciled_date'),
  reconciledBy: integer('reconciled_by'),
  reconciliationNotes: text('reconciliation_notes'),
  
  // Status
  status: text('status').default('pending'), // pending, reconciled, discrepancy
  
  // Audit
  createdBy: integer('created_by'),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

// تفاصيل كشوف الحسابات - Bank Statement Lines
export const bankStatementLines = sqliteTable('bank_statement_lines', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  statementId: integer('statement_id').notNull(),
  
  // Transaction Details
  transactionDate: text('transaction_date').notNull(),
  valueDate: text('value_date'),
  
  // Reference
  referenceNumber: text('reference_number'),
  checkNumber: text('check_number'),
  
  // Description
  description: text('description').notNull(),
  payee: text('payee'),
  
  // Amounts
  debit: real('debit').default(0),
  credit: real('credit').default(0),
  balance: real('balance').notNull(),
  
  // Matching
  isMatched: integer('is_matched').default(0),
  matchedTransactionId: integer('matched_transaction_id'),
  matchedDate: text('matched_date'),
  
  // Category
  category: text('category'),
  tags: text('tags'), // JSON array
  
  // Status
  status: text('status').default('pending'), // pending, matched, unmatched
  
  // Order
  lineNumber: integer('line_number').notNull(),
});

// التدفقات النقدية - Cash Flow
export const cashFlow = sqliteTable('cash_flow', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  flowDate: text('flow_date').notNull(),
  
  // Type
  flowType: text('flow_type').notNull(), // operating, investing, financing
  flowCategory: text('flow_category').notNull(),
  flowSubCategory: text('flow_sub_category'),
  
  // Direction
  direction: text('direction').notNull(), // inflow, outflow
  
  // Amount
  amount: real('amount').notNull(),
  
  // Account
  paymentMethodId: integer('payment_method_id').notNull(),
  accountCode: text('account_code').notNull(),
  
  // Reference
  referenceType: text('reference_type'),
  referenceId: integer('reference_id'),
  referenceCode: text('reference_code'),
  
  // Description
  description: text('description').notNull(),
  notes: text('notes'),
  
  // Period
  fiscalYear: integer('fiscal_year').notNull(),
  fiscalMonth: integer('fiscal_month').notNull(),
  fiscalWeek: integer('fiscal_week').notNull(),
  
  // Status
  status: text('status').default('actual'), // actual, forecast, budget
  
  // Audit
  createdBy: integer('created_by'),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

// الميزانيات - Budgets
export const budgets = sqliteTable('budgets', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  budgetCode: text('budget_code').notNull().unique(),
  budgetName: text('budget_name').notNull(),
  
  // Period
  fiscalYear: integer('fiscal_year').notNull(),
  startDate: text('start_date').notNull(),
  endDate: text('end_date').notNull(),
  
  // Type
  budgetType: text('budget_type').notNull(), // annual, quarterly, monthly
  
  // Amounts
  totalBudget: real('total_budget').notNull(),
  allocatedBudget: real('allocated_budget').default(0),
  usedBudget: real('used_budget').default(0),
  remainingBudget: real('remaining_budget').notNull(),
  
  // Status
  status: text('status').default('draft'), // draft, approved, active, closed
  approvedBy: integer('approved_by'),
  approvedAt: text('approved_at'),
  
  // Audit
  createdBy: integer('created_by'),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

// تفاصيل الميزانيات - Budget Lines
export const budgetLines = sqliteTable('budget_lines', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  budgetId: integer('budget_id').notNull(),
  
  // Account
  accountCode: text('account_code').notNull(),
  accountName: text('account_name').notNull(),
  
  // Period
  period: text('period').notNull(), // 2024-01, 2024-Q1, 2024
  
  // Amounts
  budgetAmount: real('budget_amount').notNull(),
  actualAmount: real('actual_amount').default(0),
  variance: real('variance').default(0),
  variancePercentage: real('variance_percentage').default(0),
  
  // Forecast
  forecastAmount: real('forecast_amount'),
  
  // Notes
  notes: text('notes'),
  
  // Status
  status: text('status').default('active'),
});

// التقارير المالية - Financial Reports
export const financialReports = sqliteTable('financial_reports', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  reportCode: text('report_code').notNull().unique(),
  reportName: text('report_name').notNull(),
  
  // Type
  reportType: text('report_type').notNull(), // income_statement, balance_sheet, cash_flow, trial_balance
  
  // Period
  periodType: text('period_type').notNull(), // daily, weekly, monthly, quarterly, annual
  fromDate: text('from_date').notNull(),
  toDate: text('to_date').notNull(),
  
  // Data (JSON)
  reportData: text('report_data').notNull(), // JSON with complete report data
  
  // Status
  status: text('status').default('generated'), // generated, reviewed, approved, published
  
  // Review
  reviewedBy: integer('reviewed_by'),
  reviewedAt: text('reviewed_at'),
  reviewNotes: text('review_notes'),
  
  // Approval
  approvedBy: integer('approved_by'),
  approvedAt: text('approved_at'),
  
  // Export
  exportedFormats: text('exported_formats'), // JSON array ['pdf', 'excel', 'csv']
  
  // Audit
  generatedBy: integer('generated_by'),
  generatedAt: text('generated_at').default(sql`CURRENT_TIMESTAMP`),
});

// مراكز التكلفة - Cost Centers
export const costCenters = sqliteTable('cost_centers', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  centerCode: text('center_code').notNull().unique(),
  centerName: text('center_name').notNull(),
  
  // Hierarchy
  parentCenterCode: text('parent_center_code'),
  level: integer('level').notNull(),
  
  // Type
  centerType: text('center_type').notNull(), // department, project, location, service
  
  // Manager
  managerId: integer('manager_id'),
  
  // Budget
  allocatedBudget: real('allocated_budget').default(0),
  usedBudget: real('used_budget').default(0),
  
  // Status
  isActive: integer('is_active').default(1),
  
  // Description
  description: text('description'),
  
  // Audit
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

// الضرائب - Taxes
export const taxes = sqliteTable('taxes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  taxCode: text('tax_code').notNull().unique(),
  taxName: text('tax_name').notNull(),
  
  // Rate
  taxRate: real('tax_rate').notNull(), // percentage
  taxType: text('tax_type').notNull(), // vat, sales, withholding
  
  // Account
  taxAccountCode: text('tax_account_code').notNull(),
  
  // Application
  applicableOn: text('applicable_on').notNull(), // sales, purchases, both
  
  // Status
  isActive: integer('is_active').default(1),
  effectiveFrom: text('effective_from').notNull(),
  effectiveTo: text('effective_to'),
  
  // Description
  description: text('description'),
  
  // Audit
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

// سجل التدقيق المالي - Financial Audit Log
export const financialAuditLog = sqliteTable('financial_audit_log', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  
  // Action
  action: text('action').notNull(), // create, update, delete, approve, reject, void
  entityType: text('entity_type').notNull(), // journal, payment, ledger, etc
  entityId: integer('entity_id').notNull(),
  
  // Changes
  oldValues: text('old_values'), // JSON
  newValues: text('new_values'), // JSON
  
  // User
  userId: integer('user_id').notNull(),
  userName: text('user_name').notNull(),
  userRole: text('user_role').notNull(),
  
  // Session
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  
  // Timestamp
  timestamp: text('timestamp').default(sql`CURRENT_TIMESTAMP`),
});
