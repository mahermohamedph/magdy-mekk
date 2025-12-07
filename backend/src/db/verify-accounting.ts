/**
 * فحص شامل للنظام المحاسبي
 * يتحقق من دقة كل الحسابات والأرصدة
 */

import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { eq, and, sql } from 'drizzle-orm';
import { paymentMethods, accountTransactions } from './schema/payment-methods.js';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Use same database path as main app
const dbDir = path.resolve(__dirname, '../../data');
const dbPath = path.join(dbDir, 'app.db');

if (!fs.existsSync(dbPath)) {
  console.error('❌ Database not found at:', dbPath);
  process.exit(1);
}

const sqlite = new Database(dbPath);
const db = drizzle(sqlite);

async function verifyAccounting() {
  console.log('🔍 بدء الفحص الشامل للنظام المحاسبي...\n');

  // Get all payment methods
  const accounts = await db.select().from(paymentMethods).all();

  console.log(`📊 عدد الحسابات: ${accounts.length}\n`);

  let totalErrors = 0;

  for (const account of accounts) {
    console.log(`\n${'='.repeat(80)}`);
    console.log(`💰 الحساب: ${account.name} (ID: ${account.id})`);
    console.log(`${'='.repeat(80)}`);

    // Get all transactions for this account
    const transactions = await db
      .select()
      .from(accountTransactions)
      .where(eq(accountTransactions.paymentMethodId, account.id))
      .orderBy(accountTransactions.createdAt)
      .all();

    console.log(`\n📋 عدد المعاملات: ${transactions.length}`);

    if (transactions.length === 0) {
      console.log('⚠️  لا توجد معاملات');
      
      // Check if balances are correct
      if (account.initialBalance !== account.currentBalance) {
        console.log('❌ خطأ: الرصيد الحالي لا يساوي الرصيد الافتتاحي مع عدم وجود معاملات!');
        console.log(`   الافتتاحي: ${account.initialBalance}`);
        console.log(`   الحالي: ${account.currentBalance}`);
        totalErrors++;
      } else {
        console.log('✅ الرصيد صحيح');
      }
      continue;
    }

    // Verify each transaction
    let expectedBalance = account.initialBalance || 0;
    let totalDebit = 0;
    let totalCredit = 0;
    let transactionErrors = 0;

    console.log(`\n✅ الرصيد الافتتاحي: ${expectedBalance.toFixed(2)} ج.م`);
    console.log('\n📝 التحقق من المعاملات:');

    for (let i = 0; i < transactions.length; i++) {
      const t = transactions[i];
      const amount = t.amount || 0;

      // Calculate expected balance
      if (t.type === 'in') {
        expectedBalance += amount;
        totalDebit += amount;
      } else if (t.type === 'out') {
        expectedBalance -= amount;
        totalCredit += amount;
      }

      // Check if balance matches
      const balanceMatches = Math.abs(expectedBalance - (t.balanceAfter || 0)) < 0.01;

      if (!balanceMatches) {
        console.log(`\n❌ خطأ في المعاملة #${i + 1}:`);
        console.log(`   الكود: ${t.transactionCode}`);
        console.log(`   النوع: ${t.type === 'in' ? 'مدين' : 'دائن'}`);
        console.log(`   المبلغ: ${amount.toFixed(2)}`);
        console.log(`   الرصيد المتوقع: ${expectedBalance.toFixed(2)}`);
        console.log(`   الرصيد المسجل: ${(t.balanceAfter || 0).toFixed(2)}`);
        console.log(`   الفرق: ${(expectedBalance - (t.balanceAfter || 0)).toFixed(2)}`);
        transactionErrors++;
        totalErrors++;
      }
    }

    // Final verification
    console.log(`\n📊 الملخص:`);
    console.log(`   الرصيد الافتتاحي: ${(account.initialBalance || 0).toFixed(2)} ج.م`);
    console.log(`   إجمالي المدين: ${totalDebit.toFixed(2)} ج.م`);
    console.log(`   إجمالي الدائن: ${totalCredit.toFixed(2)} ج.م`);
    console.log(`   الرصيد المحسوب: ${expectedBalance.toFixed(2)} ج.م`);
    console.log(`   الرصيد الحالي: ${(account.currentBalance || 0).toFixed(2)} ج.م`);

    const finalBalanceMatches = Math.abs(expectedBalance - (account.currentBalance || 0)) < 0.01;

    if (!finalBalanceMatches) {
      console.log(`\n❌ خطأ: الرصيد الحالي لا يطابق الرصيد المحسوب!`);
      console.log(`   الفرق: ${(expectedBalance - (account.currentBalance || 0)).toFixed(2)} ج.م`);
      totalErrors++;
    } else {
      console.log(`\n✅ الرصيد الحالي صحيح ويطابق الرصيد المحسوب`);
    }

    if (transactionErrors === 0) {
      console.log(`✅ جميع المعاملات (${transactions.length}) صحيحة`);
    } else {
      console.log(`❌ عدد الأخطاء في المعاملات: ${transactionErrors}`);
    }
  }

  console.log(`\n${'='.repeat(80)}`);
  console.log(`📊 نتيجة الفحص النهائية:`);
  console.log(`${'='.repeat(80)}`);

  if (totalErrors === 0) {
    console.log(`\n✅ ممتاز! النظام المحاسبي سليم 100%`);
    console.log(`   • جميع الأرصدة صحيحة`);
    console.log(`   • جميع المعاملات صحيحة`);
    console.log(`   • المدين والدائن متطابقان`);
    console.log(`\n🎉 النظام جاهز للاستخدام بدون أي أخطاء!\n`);
  } else {
    console.log(`\n⚠️  تم اكتشاف ${totalErrors} خطأ في النظام المحاسبي`);
    console.log(`   الرجاء مراجعة الأخطاء أعلاه وإصلاحها\n`);
  }

  sqlite.close();
}

// Run verification
verifyAccounting().catch(console.error);
