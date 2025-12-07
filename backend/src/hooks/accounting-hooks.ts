/**
 * Accounting Hooks - ربط تلقائي لكل المعاملات المالية بالنظام المحاسبي
 */

import { accountingService } from '../services/accounting-service.js';
import { db } from '../db/index.js';
import { bookings } from '../db/schema/bookings.js';
import { payments } from '../db/schema/payments.js';
import { commissions } from '../db/schema/commissions.js';
import { expenses } from '../db/schema/expenses.js';
import { accountTransactions } from '../db/schema/payment-methods.js';
import { eq } from 'drizzle-orm';

/**
 * Hook لتسجيل الحجز في النظام المحاسبي
 */
export async function onBookingCreated(bookingId: number, userId: number): Promise<void> {
  try {
    const booking = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, bookingId))
      .get();

    if (!booking) return;

    // تسجيل الحجز كإيراد
    await accountingService.recordTransaction({
      type: 'booking',
      referenceId: bookingId,
      referenceCode: booking.bookingCode,
      amount: booking.totalPrice,
      paymentMethodId: 1, // Default payment method - يجب تحديثه
      customerId: booking.customerId,
      partnerId: booking.partnerId || undefined,
      employeeId: booking.employeeId || undefined,
      description: `حجز رقم ${booking.bookingCode} - ${booking.location}`,
      date: booking.createdAt,
    }, userId);
  } catch (error) {
    console.error('Error recording booking in accounting:', error);
  }
}

/**
 * Hook لتسجيل الدفعة في النظام المحاسبي
 */
export async function onPaymentCreated(paymentId: number, userId: number): Promise<void> {
  try {
    const payment = await db
      .select()
      .from(payments)
      .where(eq(payments.id, paymentId))
      .get();

    if (!payment) return;

    // تسجيل الدفعة
    await accountingService.recordTransaction({
      type: 'payment',
      referenceId: paymentId,
      referenceCode: `PAY-${paymentId}`,
      amount: payment.amount,
      paymentMethodId: 1, // Default - يجب تحديثه بناء على payment.method
      customerId: undefined, // يجب جلبه من الحجز
      description: `دفعة على الحجز ${payment.bookingId} - ${payment.method}`,
      date: payment.createdAt,
    }, userId);
  } catch (error) {
    console.error('Error recording payment in accounting:', error);
  }
}

/**
 * Hook لتسجيل العمولة في النظام المحاسبي
 */
export async function onCommissionCreated(commissionId: number, userId: number): Promise<void> {
  try {
    const commission = await db
      .select()
      .from(commissions)
      .where(eq(commissions.id, commissionId))
      .get();

    if (!commission) return;

    // تسجيل العمولة كمصروف
    await accountingService.recordTransaction({
      type: 'commission',
      referenceId: commissionId,
      referenceCode: `COM-${commissionId}`,
      amount: commission.amount,
      paymentMethodId: 1, // Default payment method
      partnerId: commission.partnerId || undefined,
      description: `عمولة ${commission.mode} - الحجز ${commission.bookingId}`,
      date: commission.createdAt,
    }, userId);
  } catch (error) {
    console.error('Error recording commission in accounting:', error);
  }
}

/**
 * Hook لتسجيل الاسترداد في النظام المحاسبي
 */
export async function onRefundCreated(refundData: any, userId: number): Promise<void> {
  try {
    // تسجيل الاسترداد
    await accountingService.recordTransaction({
      type: 'refund',
      referenceId: refundData.id,
      referenceCode: `REF-${refundData.id}`,
      amount: refundData.amount,
      paymentMethodId: refundData.paymentMethodId,
      customerId: refundData.customerId,
      description: `استرداد مبلغ ${refundData.amount} - ${refundData.reason}`,
      date: refundData.date,
    }, userId);
  } catch (error) {
    console.error('Error recording refund in accounting:', error);
  }
}

/**
 * Hook لتسجيل التحويل بين الحسابات
 */
export async function onTransferCreated(transferData: any, userId: number): Promise<void> {
  try {
    // تسجيل الخصم من الحساب المصدر
    await accountingService.recordTransaction({
      type: 'transfer',
      referenceId: transferData.id,
      referenceCode: `TRF-${transferData.id}-OUT`,
      amount: transferData.amount,
      paymentMethodId: transferData.fromMethodId,
      description: `تحويل إلى ${transferData.toMethodName}`,
      date: transferData.date,
    }, userId);

    // تسجيل الإضافة للحساب الهدف
    await accountingService.recordTransaction({
      type: 'transfer',
      referenceId: transferData.id,
      referenceCode: `TRF-${transferData.id}-IN`,
      amount: transferData.amount,
      paymentMethodId: transferData.toMethodId,
      description: `تحويل من ${transferData.fromMethodName}`,
      date: transferData.date,
    }, userId);
  } catch (error) {
    console.error('Error recording transfer in accounting:', error);
  }
}

/**
 * Hook لتسجيل المصروف في النظام المحاسبي
 */
export async function onExpenseCreated(expenseData: any, userId: number): Promise<void> {
  try {
    await accountingService.recordTransaction({
      type: 'expense',
      referenceId: expenseData.id,
      referenceCode: `EXP-${expenseData.id}`,
      amount: expenseData.amount,
      paymentMethodId: expenseData.paymentMethodId,
      description: `${expenseData.category} - ${expenseData.description}`,
      date: expenseData.date,
    }, userId);
  } catch (error) {
    console.error('Error recording expense in accounting:', error);
  }
}
