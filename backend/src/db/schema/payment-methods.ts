/**
 * Payment Methods & Account Transactions Schema
 * نظام طرق الدفع والحسابات المتقدم
 */

import { sqliteTable, integer, text, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

/**
 * Payment Methods - طرق الدفع التي تمتلكها الشركة
 * مثال: حساب انستاباي، محفظة فودافون كاش، حساب بنكي، كاش
 */
export const paymentMethods = sqliteTable('payment_methods', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  
  // Basic Info
  name: text('name').notNull(), // e.g., "انستاباي - الحساب الرئيسي"
  type: text('type').notNull(), // cash, instapay, vodafone_cash, bank_transfer, credit_card, other
  
  // Account Details
  accountNumber: text('account_number'), // رقم الحساب أو المحفظة
  accountHolderName: text('account_holder_name'), // اسم صاحب الحساب
  bankName: text('bank_name'), // اسم البنك (للحسابات البنكية)
  branchName: text('branch_name'), // اسم الفرع
  iban: text('iban'), // IBAN للحسابات البنكية
  swiftCode: text('swift_code'), // SWIFT Code
  
  // Balance Tracking
  initialBalance: real('initial_balance').notNull().default(0), // الرصيد الافتتاحي
  currentBalance: real('current_balance').notNull().default(0), // الرصيد الحالي
  
  // Status & Settings
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  isPrimary: integer('is_primary', { mode: 'boolean' }).notNull().default(false), // الحساب الرئيسي
  allowBookingPayments: integer('allow_booking_payments', { mode: 'boolean' }).notNull().default(true),
  allowRefunds: integer('allow_refunds', { mode: 'boolean' }).notNull().default(true),
  
  // Additional Info
  description: text('description'),
  notes: text('notes'),
  
  // Metadata
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

/**
 * Account Transactions - حركات الحسابات
 * كل معاملة مالية على أي حساب
 */
export const accountTransactions = sqliteTable('account_transactions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  
  // Transaction Info
  transactionCode: text('transaction_code').notNull().unique(), // كود المعاملة: TXN-YYYYMM-####
  paymentMethodId: integer('payment_method_id').notNull().references(() => paymentMethods.id),
  
  type: text('type').notNull(), // in (دخل), out (خرج)
  amount: real('amount').notNull(),
  balanceBefore: real('balance_before').notNull(),
  balanceAfter: real('balance_after').notNull(),
  
  // Reference (ما هو مصدر المعاملة)
  referenceType: text('reference_type').notNull(), // booking, cancellation, expense, transfer, adjustment
  referenceId: integer('reference_id'), // ID of the booking, cancellation, etc.
  
  // Details
  description: text('description').notNull(),
  notes: text('notes'),
  
  // Date & User
  transactionDate: text('transaction_date').notNull(),
  createdBy: integer('created_by'), // user ID
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

/**
 * Booking Cancellations - إلغاء الحجوزات
 */
export const bookingCancellations = sqliteTable('booking_cancellations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  
  // Booking Reference
  bookingId: integer('booking_id').notNull(), // references bookings.id
  bookingCode: text('booking_code').notNull(),
  
  // Cancellation Info
  cancellationCode: text('cancellation_code').notNull().unique(), // CN-YYYYMM-####
  cancellationDate: text('cancellation_date').notNull(),
  cancellationReason: text('cancellation_reason').notNull(),
  
  // Financial Details
  totalPaid: real('total_paid').notNull(), // المبلغ الذي تم دفعه
  refundAmount: real('refund_amount').notNull(), // المبلغ المسترد
  deductionAmount: real('deduction_amount').notNull().default(0), // المبلغ المخصوم (رسوم إلغاء)
  deductionReason: text('deduction_reason'), // سبب الخصم
  
  // Refund Method
  refundMethodId: integer('refund_method_id'), // references payment_methods.id (من أي حساب تم الاسترداد)
  refundMethod: text('refund_method'), // cash, instapay, vodafone_cash, bank_transfer
  refundReference: text('refund_reference'), // رقم مرجعي للاسترداد
  
  // Customer Info (نسخة من بيانات العميل وقت الإلغاء)
  customerId: integer('customer_id'),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone'),
  
  // Booking Info (نسخة من بيانات الحجز وقت الإلغاء)
  tripDate: text('trip_date'),
  location: text('location'),
  totalPrice: real('total_price'),
  
  // Status
  status: text('status').notNull().default('pending'), // pending, completed, rejected
  
  // User & Approval
  cancelledBy: integer('cancelled_by'), // user ID who cancelled
  approvedBy: integer('approved_by'), // user ID who approved
  approvedAt: text('approved_at'),
  
  // Notes
  notes: text('notes'),
  
  // Metadata
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

// Type exports
export type PaymentMethod = typeof paymentMethods.$inferSelect;
export type NewPaymentMethod = typeof paymentMethods.$inferInsert;
export type AccountTransaction = typeof accountTransactions.$inferSelect;
export type NewAccountTransaction = typeof accountTransactions.$inferInsert;
export type BookingCancellation = typeof bookingCancellations.$inferSelect;
export type NewBookingCancellation = typeof bookingCancellations.$inferInsert;

