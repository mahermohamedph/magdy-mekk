import { sqlite } from './index.js';

console.log('🔍 Checking sales system tables...\n');

try {
  // Check if lead_assignments exists
  const leadAssignmentsCheck = sqlite.prepare(`
    SELECT name FROM sqlite_master 
    WHERE type='table' AND name='lead_assignments'
  `).get();

  console.log('lead_assignments table:', leadAssignmentsCheck ? '✅ EXISTS' : '❌ NOT FOUND');

  if (leadAssignmentsCheck) {
    const count = sqlite.prepare(`SELECT COUNT(*) as count FROM lead_assignments`).get();
    console.log(`  - Records: ${(count as any)?.count || 0}`);
  }

  // Check if sales_daily_stats exists
  const salesDailyStatsCheck = sqlite.prepare(`
    SELECT name FROM sqlite_master 
    WHERE type='table' AND name='sales_daily_stats'
  `).get();

  console.log('sales_daily_stats table:', salesDailyStatsCheck ? '✅ EXISTS' : '❌ NOT FOUND');

  if (salesDailyStatsCheck) {
    const count = sqlite.prepare(`SELECT COUNT(*) as count FROM sales_daily_stats`).get();
    console.log(`  - Records: ${(count as any)?.count || 0}`);
  }

  // Check if leads table exists (required for foreign key)
  const leadsCheck = sqlite.prepare(`
    SELECT name FROM sqlite_master 
    WHERE type='table' AND name='leads'
  `).get();

  console.log('leads table:', leadsCheck ? '✅ EXISTS' : '❌ NOT FOUND');

  console.log('\n✅ Check completed');
} catch (error: any) {
  console.error('❌ Error checking tables:', error);
  console.error('Error details:', error.message, error.stack);
}

