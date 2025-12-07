import { db } from './index.js';
import { sql } from 'drizzle-orm';

async function checkData() {
  try {
    console.log('🔍 Checking database data...\n');
    
    // Check payment methods
    const paymentMethods = await db.all(sql`SELECT * FROM payment_methods`);
    console.log('💳 Payment Methods:');
    console.log('Total:', paymentMethods.length);
    paymentMethods.forEach((pm: any) => {
      console.log(`  - ${pm.name}: ${pm.current_balance || pm.currentBalance || 0} EGP (${pm.type})`);
    });
    
    // Check account transactions
    const transactions = await db.all(sql`SELECT * FROM account_transactions ORDER BY created_at DESC LIMIT 10`);
    console.log('\n📊 Account Transactions:');
    console.log('Recent transactions:', transactions.length);
    transactions.forEach((t: any) => {
      console.log(`  - ${t.transaction_code}: ${t.amount} EGP (${t.type}) - ${t.description}`);
    });
    
    // Count all transactions
    const transactionCount = await db.get(sql`SELECT COUNT(*) as count FROM account_transactions`);
    console.log('Total transactions in database:', (transactionCount as any)?.count || 0);
    
    // Check general ledger
    const ledgerEntries = await db.all(sql`SELECT * FROM general_ledger ORDER BY entry_date DESC LIMIT 10`);
    console.log('\n📚 General Ledger:');
    console.log('Recent entries:', ledgerEntries.length);
    ledgerEntries.forEach((entry: any) => {
      console.log(`  - ${entry.entry_number}: ${entry.account_name} - Debit: ${entry.debit}, Credit: ${entry.credit}`);
    });
    
    // Count all ledger entries
    const ledgerCount = await db.get(sql`SELECT COUNT(*) as count FROM general_ledger`);
    console.log('Total ledger entries:', (ledgerCount as any)?.count || 0);
    
    // Check for transactions in the last 30 days
    const recentTransactions = await db.all(sql`
      SELECT 
        payment_method_id,
        COUNT(*) as count,
        SUM(amount) as total
      FROM account_transactions 
      WHERE date(created_at) >= date('now', '-30 days')
      GROUP BY payment_method_id
    `);
    console.log('\n📈 Last 30 days summary:');
    recentTransactions.forEach((summary: any) => {
      console.log(`  - Payment Method ${summary.payment_method_id}: ${summary.count} transactions, Total: ${summary.total} EGP`);
    });
    
    // Check if there are any transactions at all
    const allTransactionsCount = await db.get(sql`SELECT COUNT(*) as count FROM account_transactions`);
    const allLedgerCount = await db.get(sql`SELECT COUNT(*) as count FROM general_ledger`);
    
    console.log('\n📊 Database Summary:');
    console.log(`  - Total Account Transactions: ${(allTransactionsCount as any)?.count || 0}`);
    console.log(`  - Total General Ledger Entries: ${(allLedgerCount as any)?.count || 0}`);
    console.log(`  - Payment Methods: ${paymentMethods.length}`);
    
    // Check bookings
    const bookingsCount = await db.get(sql`SELECT COUNT(*) as count FROM bookings`);
    console.log(`  - Total Bookings: ${(bookingsCount as any)?.count || 0}`);
    
    // Check payments
    const paymentsCount = await db.get(sql`SELECT COUNT(*) as count FROM payments`);
    console.log(`  - Total Payments: ${(paymentsCount as any)?.count || 0}`);
    
  } catch (error) {
    console.error('❌ Error checking data:', error);
  }
}

checkData().then(() => {
  console.log('\n✅ Data check completed!');
  process.exit(0);
}).catch((error) => {
  console.error('❌ Failed:', error);
  process.exit(1);
});
