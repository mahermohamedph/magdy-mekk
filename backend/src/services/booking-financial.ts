/**
 * Booking Financial Service
 * يدير العمليات المالية للحجوزات بشكل تلقائي
 */

import { db } from '../db/index.js';
import { paymentMethods, accountTransactions } from '../db/schema/index.js';
import { flightBookings, airlines, airlineTransactions } from '../db/schema/flights.js';
import { eq, and, sql } from 'drizzle-orm';

// تحديث حالة الحجز بناءً على المبلغ المدفوع
export function calculateBookingStatus(totalPrice: number, paidAmount: number): string {
  if (paidAmount === 0) {
    return 'pending'; // لم يدفع شيء
  } else if (paidAmount >= totalPrice) {
    return 'paid'; // مدفوع بالكامل
  } else if (paidAmount > 0 && paidAmount < totalPrice) {
    return 'partially_paid'; // مدفوع جزئياً
  }
  return 'pending';
}

// توليد كود معاملة تلقائي
export function generateTransactionCode(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `TXN-${year}${month}-${random}`;
}

interface CreateTransactionParams {
  paymentMethodId: number;
  type: 'in' | 'out';
  amount: number;
  referenceType: 'booking' | 'booking_update' | 'cancellation' | 'transfer' | 'manual';
  referenceId?: number;
  description: string;
  notes?: string;
  transactionDate?: string; // ✅ إضافة تاريخ اختياري
  createdBy?: number;
}

// إنشاء معاملة مالية وتحديث الرصيد تلقائياً
export async function createTransaction(params: CreateTransactionParams) {
  const {
    paymentMethodId,
    type,
    amount,
    referenceType,
    referenceId,
    description,
    notes,
    transactionDate, // ✅ استقبال التاريخ
    createdBy,
  } = params;

  // 1. جلب الحساب الحالي
  const method = await db
    .select()
    .from(paymentMethods)
    .where(eq(paymentMethods.id, paymentMethodId))
    .get();

  if (!method) {
    throw new Error('Payment method not found');
  }

  const balanceBefore = method.currentBalance;
  const balanceAfter = type === 'in'
    ? balanceBefore + amount
    : balanceBefore - amount;

  // 2. التحقق من الرصيد الكافي (للخروج)
  if (type === 'out' && balanceAfter < 0) {
    throw new Error(`Insufficient balance. Current: ${balanceBefore}, Required: ${amount}`);
  }

  // 3. إنشاء المعاملة
  const transactionCode = generateTransactionCode();

  // ✅ استخدام التاريخ المحدد أو تاريخ اليوم
  const finalDate = transactionDate || new Date().toISOString();

  console.log(`💰 createTransaction called:`);
  console.log(`   Payment Method: ${paymentMethodId}`);
  console.log(`   Type: ${type}`);
  console.log(`   Amount: ${amount} ج`);
  console.log(`   Reference: ${referenceType} #${referenceId || 'N/A'}`);
  console.log(`   Description: ${description}`);
  console.log(`   Transaction Date: ${finalDate}`);

  const transaction = await db
    .insert(accountTransactions)
    .values({
      transactionCode,
      paymentMethodId,
      type,
      amount,
      balanceBefore,
      balanceAfter,
      referenceType,
      referenceId,
      description,
      notes,
      transactionDate: finalDate, // ✅ استخدام التاريخ الصحيح
      createdBy,
    })
    .returning();

  // 4. تحديث رصيد الحساب
  await db
    .update(paymentMethods)
    .set({
      currentBalance: balanceAfter,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(paymentMethods.id, paymentMethodId));

  return {
    transaction: transaction[0],
    balanceBefore,
    balanceAfter,
  };
}

interface ProcessBookingPaymentParams {
  bookingId: number;
  bookingCode: string;
  customerName: string;
  paymentMethodId: number;
  amount: number;
  isUpdate?: boolean;
  previousAmount?: number;
  transactionDate?: string; // ✅ إضافة التاريخ
  createdBy?: number;
}

// معالجة دفعة حجز (جديد أو تحديث)
export async function processBookingPayment(params: ProcessBookingPaymentParams) {
  const {
    bookingId,
    bookingCode,
    customerName,
    paymentMethodId,
    amount,
    isUpdate = false,
    previousAmount = 0,
    transactionDate, // ✅ استقبال التاريخ
    createdBy,
  } = params;

  console.log(`💳 processBookingPayment called:`);
  console.log(`   Booking: ${bookingCode} (ID: ${bookingId})`);
  console.log(`   Customer: ${customerName}`);
  console.log(`   Payment Method: ${paymentMethodId}`);
  console.log(`   Amount: ${amount} ج`);
  console.log(`   Is Update: ${isUpdate}`);
  console.log(`   Previous Amount: ${previousAmount} ج`);

  // إذا كان تحديث، نحسب الفرق
  const diff = amount - previousAmount;

  console.log(`   Calculated Diff: ${diff} ج`);

  if (diff === 0) {
    console.log(`   ⚠️ No change in amount, skipping transaction`);
    return null; // لا يوجد تغيير
  }

  const type = diff > 0 ? 'in' : 'out';
  const actualAmount = Math.abs(diff);

  console.log(`   Transaction Type: ${type}`);
  console.log(`   Actual Amount: ${actualAmount} ج`);

  const description = isUpdate
    ? `تحديث دفعة حجز ${bookingCode} - ${customerName}`
    : `دفعة حجز ${bookingCode} - ${customerName}`;

  console.log(`   Creating transaction...`);

  const transactionResult = await createTransaction({
    paymentMethodId,
    type,
    amount: actualAmount,
    referenceType: isUpdate ? 'booking_update' : 'booking',
    referenceId: bookingId,
    description,
    notes: isUpdate ? `المبلغ السابق: ${previousAmount} ج، المبلغ الجديد: ${amount} ج` : undefined,
    transactionDate, // ✅ تمرير التاريخ
    createdBy,
  });

  console.log(`   ✅ Transaction created: ${transactionResult.transaction.transactionCode}`);
  console.log(`   Balance: ${transactionResult.balanceBefore} → ${transactionResult.balanceAfter} ج`);

  return transactionResult;
}

interface TransferBalanceParams {
  fromMethodId: number;
  toMethodId: number;
  amount: number;
  reason: string;
  notes?: string;
  createdBy?: number;
}

// تحويل رصيد بين حسابات
export async function transferBalance(params: TransferBalanceParams) {
  const { fromMethodId, toMethodId, amount, reason, notes, createdBy } = params;

  if (fromMethodId === toMethodId) {
    throw new Error('Cannot transfer to the same account');
  }

  if (amount <= 0) {
    throw new Error('Amount must be positive');
  }

  // 1. سحب من الحساب الأول (out)
  const outTxn = await createTransaction({
    paymentMethodId: fromMethodId,
    type: 'out',
    amount,
    referenceType: 'transfer',
    description: `تحويل إلى حساب آخر - ${reason}`,
    notes: notes ? `${notes} (إلى: ${toMethodId})` : `تحويل إلى: ${toMethodId}`,
    createdBy,
  });

  // 2. إضافة إلى الحساب الثاني (in)
  const inTxn = await createTransaction({
    paymentMethodId: toMethodId,
    type: 'in',
    amount,
    referenceType: 'transfer',
    description: `تحويل من حساب آخر - ${reason}`,
    notes: notes ? `${notes} (من: ${fromMethodId})` : `تحويل من: ${fromMethodId}`,
    createdBy,
  });

  return {
    fromAccount: outTxn,
    toAccount: inTxn,
  };
}

// إنشاء معاملة شركة طيران
export async function createAirlineTransaction(params: {
  airlineId: number;
  bookingId?: number;
  transactionType: string;
  debit: number;
  credit: number;
  description: string;
  transactionDate?: string;
  createdBy?: number;
}) {
  const { airlineId, bookingId, transactionType, debit, credit, description, transactionDate, createdBy } = params;

  // 1. إنشاء المعاملة
  await db.insert(airlineTransactions).values({
    airlineId,
    bookingId,
    transactionType,
    transactionDate: transactionDate || new Date().toISOString(),
    debit,
    credit,
    description,
    createdBy,
  });

  // 2. تحديث رصيد الشركة
  await updateAirlineBalance(airlineId);
}

// تحديث رصيد شركة الطيران
export async function updateAirlineBalance(airlineId: number) {
  // 1. حساب إجمالي الحركات من جدول المعاملات
  const result = await db
    .select({
      totalDebit: sql<number>`sum(${airlineTransactions.debit})`,
      totalCredit: sql<number>`sum(${airlineTransactions.credit})`
    })
    .from(airlineTransactions)
    .where(eq(airlineTransactions.airlineId, airlineId))
    .get();

  const totalDebit = result?.totalDebit || 0;   // مبالغ مستحقة للشركة (علينا)
  const totalCredit = result?.totalCredit || 0; // مبالغ مدفوعة للشركة (سداد)

  // الرصيد: موجب = لنا (دفعنا أكثر مما علينا)، سالب = علينا (علينا أكثر مما دفعنا)
  const currentBalance = totalCredit - totalDebit;

  // تحديث بيانات الشركة
  await db.update(airlines)
    .set({
      totalDebit,
      totalCredit,
      currentBalance,
      updatedAt: new Date().toISOString()
    })
    .where(eq(airlines.id, airlineId));

  return {
    totalDebit,
    totalCredit,
    currentBalance
  };
}
