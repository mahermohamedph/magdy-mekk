/**
 * Treasury Routes - عمليات الخزنة المتقدمة
 */

import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { paymentMethods, accountTransactions, bookings, customers, payments, commissions } from '../db/schema/index.js';
import { eq, and, gte, lte, desc, sql, asc } from 'drizzle-orm';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';
import { z } from 'zod';
import { validate } from '../middleware/validation.js';
import { createTransaction, transferBalance, calculateBookingStatus, processBookingPayment } from '../services/booking-financial.js';

const router = Router();

// Validation Schemas
const addPaymentSchema = z.object({
  paymentMethodId: z.number().int().positive(),
  amount: z.number().positive(),
  type: z.enum(['in', 'out']),
  reason: z.string().min(3),
  notes: z.string().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const bookingPaymentSchema = z.object({
  bookingId: z.number().int().positive(),
  paymentMethodId: z.number().int().positive(),
  amount: z.number().positive(),
  notes: z.string().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), // ✅ تاريخ اختياري
});

const transferSchema = z.object({
  fromMethodId: z.number().int().positive(),
  toMethodId: z.number().int().positive(),
  amount: z.number().positive(),
  reason: z.string().min(3),
  notes: z.string().optional(),
});

// تسجيل دفعة على حجز موجود
router.post(
  '/booking-payment',
  authenticate,
  authorize('payments', 'create'),
  validate(bookingPaymentSchema),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { bookingId, paymentMethodId, amount, notes, date } = req.body;

      console.log(`💰 تسجيل دفعة جديدة على حجز ${bookingId}...`);
      console.log(`   التاريخ: ${date || 'اليوم'}`);

      // جلب الحجز
      const booking = await db.select().from(bookings).where(eq(bookings.id, bookingId)).get();

      if (!booking) {
        res.status(404).json({ error: 'الحجز غير موجود' });
        return;
      }

      if (booking.totalPrice - booking.paidAmount <= 0) {
        res.status(400).json({ error: 'الحجز مدفوع بالكامل بالفعل' });
        return;
      }

      // التحقق من المبلغ
      if (amount > booking.remainingAmount) {
        res.status(400).json({
          error: `المبلغ أكبر من المتبقي (${booking.remainingAmount} ج)`
        });
        return;
      }

      // جلب بيانات العميل
      const customer = await db.select().from(customers).where(eq(customers.id, booking.customerId)).get();

      // المبلغ الجديد المدفوع
      const newPaidAmount = booking.paidAmount + amount;
      const newRemainingAmount = booking.totalPrice - newPaidAmount;
      const newStatus = calculateBookingStatus(booking.totalPrice, newPaidAmount);

      // تسجيل المعاملة المالية (القسط - الدفعة الجديدة فقط)
      console.log(`📝 Processing payment: ${amount} ج (new installment)`);
      console.log(`   Previous total: ${booking.paidAmount} ج → New total: ${newPaidAmount} ج`);

      // ✅ تحويل التاريخ لـ ISO string مع الحفاظ على التاريخ المحلي
      let transactionDate: string | undefined;
      if (date) {
        // بدلاً من استخدام new Date(date) اللي بتحول لـ UTC
        // نستخدم التاريخ المحدد + الوقت الحالي بالضبط
        const [year, month, day] = date.split('-').map(Number);
        const now = new Date();
        const localDate = new Date(year, month - 1, day, now.getHours(), now.getMinutes(), now.getSeconds());
        transactionDate = localDate.toISOString();
        console.log(`📅 Transaction date: ${date} → ${transactionDate}`);
      }

      const result = await processBookingPayment({
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        customerName: customer?.name || 'عميل',
        paymentMethodId,
        amount: amount, // ✅ الدفعة الجديدة فقط (القسط)
        isUpdate: false, // ✅ دفعة جديدة، مش تحديث
        previousAmount: 0,
        transactionDate, // ✅ التاريخ المحدد
        createdBy: req.user?.id,
      });

      // تحديث الحجز
      await db.update(bookings)
        .set({
          paidAmount: newPaidAmount,
          remainingAmount: newRemainingAmount,
          status: newStatus,
          paymentMethodId, // تحديث آخر طريقة دفع
          updatedAt: new Date().toISOString(),
        })
        .where(eq(bookings.id, bookingId));

      console.log(`✅ تم تسجيل الدفعة: ${amount} ج | الإجمالي المدفوع: ${newPaidAmount}/${booking.totalPrice} ج`);
      console.log(`📊 الحالة الجديدة: ${newStatus}`);

      res.status(200).json({
        success: true,
        message: 'تم تسجيل الدفعة بنجاح',
        data: {
          booking: {
            id: booking.id,
            code: booking.bookingCode,
            totalPrice: booking.totalPrice,
            paidAmount: newPaidAmount,
            remainingAmount: newRemainingAmount,
            status: newStatus,
          },
          transaction: result?.transaction,
        },
      });
    } catch (error: any) {
      console.error('❌ Booking payment error:', error);
      res.status(500).json({
        error: 'فشل تسجيل الدفعة',
        message: error.message,
      });
    }
  }
);

// إضافة دفعة يدوية إلى الخزنة
router.post(
  '/manual-payment',
  authenticate,
  authorize('payments', 'create'),
  validate(addPaymentSchema),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { paymentMethodId, amount, type, reason, notes, date } = req.body;

      // Get payment method details
      const method = await db
        .select()
        .from(paymentMethods)
        .where(eq(paymentMethods.id, paymentMethodId))
        .get();

      if (!method) {
        res.status(404).json({ error: 'Payment method not found' });
        return;
      }

      const description = type === 'in'
        ? `إضافة دفعة: ${reason}`
        : `سحب دفعة: ${reason}`;

      // ✅ تحويل التاريخ لـ ISO string مع الحفاظ على التاريخ المحلي
      let transactionDate: string | undefined;
      if (date) {
        const [year, month, day] = date.split('-').map(Number);
        const now = new Date();
        const localDate = new Date(year, month - 1, day, now.getHours(), now.getMinutes(), now.getSeconds());
        transactionDate = localDate.toISOString();
        console.log(`📅 Manual payment date: ${date} → ${transactionDate}`);
      }

      const result = await createTransaction({
        paymentMethodId,
        type,
        amount,
        referenceType: 'manual',
        description,
        notes,
        transactionDate, // ✅ إضافة التاريخ مباشرة
        createdBy: req.user?.id,
      });

      res.status(201).json({
        success: true,
        message: 'تم إضافة الدفعة بنجاح',
        data: {
          transaction: result.transaction,
          method: {
            id: method.id,
            name: method.name,
            balanceBefore: result.balanceBefore,
            balanceAfter: result.balanceAfter,
          },
        },
      });
    } catch (error: any) {
      console.error('Manual payment error:', error);
      res.status(500).json({
        error: 'Failed to add payment',
        message: error.message,
      });
    }
  }
);

// تحويل رصيد بين حسابات
router.post(
  '/transfer',
  authenticate,
  authorize('payments', 'create'),
  validate(transferSchema),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { fromMethodId, toMethodId, amount, reason, notes } = req.body;

      // Get payment methods
      const fromMethod = await db
        .select()
        .from(paymentMethods)
        .where(eq(paymentMethods.id, fromMethodId))
        .get();

      const toMethod = await db
        .select()
        .from(paymentMethods)
        .where(eq(paymentMethods.id, toMethodId))
        .get();

      if (!fromMethod || !toMethod) {
        res.status(404).json({ error: 'Payment method not found' });
        return;
      }

      const result = await transferBalance({
        fromMethodId,
        toMethodId,
        amount,
        reason,
        notes,
        createdBy: req.user?.id,
      });

      res.status(201).json({
        success: true,
        message: 'تم تحويل الرصيد بنجاح',
        data: {
          from: {
            id: fromMethod.id,
            name: fromMethod.name,
            balanceBefore: result.fromAccount.balanceBefore,
            balanceAfter: result.fromAccount.balanceAfter,
          },
          to: {
            id: toMethod.id,
            name: toMethod.name,
            balanceBefore: result.toAccount.balanceBefore,
            balanceAfter: result.toAccount.balanceAfter,
          },
          amount,
        },
      });
    } catch (error: any) {
      console.error('Transfer error:', error);
      res.status(500).json({
        error: 'Failed to transfer balance',
        message: error.message,
      });
    }
  }
);

// Get detailed transactions with payment method names
router.get(
  '/transactions-detailed',
  authenticate,
  authorize('payments', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { from, to, methodId } = req.query;

      let query = db
        .select({
          transaction: accountTransactions,
          paymentMethod: {
            id: paymentMethods.id,
            name: paymentMethods.name,
            type: paymentMethods.type,
          },
        })
        .from(accountTransactions)
        .leftJoin(
          paymentMethods,
          eq(accountTransactions.paymentMethodId, paymentMethods.id)
        );

      const conditions = [];

      if (from) {
        conditions.push(gte(accountTransactions.transactionDate, from as string));
      }

      if (to) {
        conditions.push(lte(accountTransactions.transactionDate, to as string));
      }

      if (methodId) {
        conditions.push(eq(accountTransactions.paymentMethodId, parseInt(methodId as string)));
      }

      if (conditions.length > 0) {
        query = query.where(and(...conditions)) as any;
      }

      const results = await query
        .orderBy(desc(accountTransactions.transactionDate))
        .limit(500)
        .all();

      res.json({
        success: true,
        data: results,
      });
    } catch (error) {
      console.error('Get detailed transactions error:', error);
      res.status(500).json({ error: 'Failed to get transactions' });
    }
  }
);

// Get treasury summary
router.get(
  '/summary',
  authenticate,
  authorize('payments', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { from, to } = req.query;

      // Get all payment methods with their balances
      const methods = await db.select().from(paymentMethods).all();

      // Get transaction stats
      let txnQuery = db
        .select({
          type: accountTransactions.type,
          total: sql<number>`sum(${accountTransactions.amount})`,
          count: sql<number>`count(*)`,
        })
        .from(accountTransactions)
        .groupBy(accountTransactions.type);

      const conditions = [];
      if (from) {
        conditions.push(gte(accountTransactions.transactionDate, from as string));
      }
      if (to) {
        conditions.push(lte(accountTransactions.transactionDate, to as string));
      }

      if (conditions.length > 0) {
        txnQuery = txnQuery.where(and(...conditions)) as any;
      }

      const txnStats = await txnQuery.all();

      const totalBalance = methods.reduce((sum, m) => sum + (m.currentBalance || 0), 0);
      const activeCount = methods.filter(m => m.isActive).length;

      const inStats = txnStats.find(s => s.type === 'in');
      const outStats = txnStats.find(s => s.type === 'out');

      res.json({
        success: true,
        data: {
          totalBalance,
          activeMethodsCount: activeCount,
          totalMethodsCount: methods.length,
          transactions: {
            in: {
              total: inStats?.total || 0,
              count: inStats?.count || 0,
            },
            out: {
              total: outStats?.total || 0,
              count: outStats?.count || 0,
            },
            net: (inStats?.total || 0) - (outStats?.total || 0),
          },
          byMethod: methods.map(m => ({
            id: m.id,
            name: m.name,
            type: m.type,
            balance: m.currentBalance,
            isActive: m.isActive,
            isPrimary: m.isPrimary,
          })),
        },
      });
    } catch (error: any) {
      console.error('Get treasury summary error:', error);
      console.error('Error details:', error.message, error.stack);
      res.status(500).json({ error: 'Failed to get summary', details: error.message });
    }
  }
);

// كشف حساب تفصيلي
router.get(
  '/detailed-statement',
  authenticate,
  authorize('treasury', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { from, to, methodId, type } = req.query;

      let conditions: any[] = [];

      if (from) conditions.push(gte(accountTransactions.transactionDate, from as string));
      if (to) conditions.push(lte(accountTransactions.transactionDate, to as string));
      if (methodId) conditions.push(eq(accountTransactions.paymentMethodId, Number(methodId)));
      if (type) conditions.push(eq(accountTransactions.type, type as string));

      const transactions = await db.select({
        id: accountTransactions.id,
        code: accountTransactions.transactionCode,
        date: accountTransactions.transactionDate,
        type: accountTransactions.type,
        amount: accountTransactions.amount,
        balanceBefore: accountTransactions.balanceBefore,
        balanceAfter: accountTransactions.balanceAfter,
        description: accountTransactions.description,
        referenceType: accountTransactions.referenceType,
        referenceId: accountTransactions.referenceId,
        notes: accountTransactions.notes,
        method: paymentMethods.name,
      })
        .from(accountTransactions)
        .leftJoin(paymentMethods, eq(accountTransactions.paymentMethodId, paymentMethods.id))
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(accountTransactions.transactionDate))
        .all();

      // حساب الإجماليات
      const totals = transactions.reduce((acc, t) => {
        if (t.type === 'in') {
          acc.totalIn += t.amount;
        } else if (t.type === 'out') {
          acc.totalOut += t.amount;
        }
        return acc;
      }, { totalIn: 0, totalOut: 0 });

      res.json({
        success: true,
        data: {
          transactions,
          summary: {
            totalIn: totals.totalIn,
            totalOut: totals.totalOut,
            netBalance: totals.totalIn - totals.totalOut,
            count: transactions.length
          }
        }
      });
    } catch (error) {
      console.error('Get detailed statement error:', error);
      res.status(500).json({ error: 'Failed to get statement' });
    }
  }
);

// تقرير الإيرادات والمصروفات
router.get(
  '/income-expense-report',
  authenticate,
  authorize('treasury', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { from, to } = req.query;

      // جلب جميع المعاملات
      const transactions = await db.select()
        .from(accountTransactions)
        .where(and(
          from ? gte(accountTransactions.transactionDate, from as string) : undefined,
          to ? lte(accountTransactions.transactionDate, to as string) : undefined
        ))
        .all();

      // تصنيف المعاملات
      const categorized = transactions.reduce((acc: any, t) => {
        const category = t.referenceType || 'other';
        if (!acc[category]) {
          acc[category] = { in: 0, out: 0, count: 0 };
        }

        if (t.type === 'in') {
          acc[category].in += t.amount;
        } else if (t.type === 'out') {
          acc[category].out += t.amount;
        }
        acc[category].count++;

        return acc;
      }, {});

      res.json({
        success: true,
        data: {
          byCategory: categorized,
          totals: {
            income: transactions.filter(t => t.type === 'in').reduce((sum, t) => sum + t.amount, 0),
            expenses: transactions.filter(t => t.type === 'out').reduce((sum, t) => sum + t.amount, 0),
            netProfit: transactions.filter(t => t.type === 'in').reduce((sum, t) => sum + t.amount, 0) -
              transactions.filter(t => t.type === 'out').reduce((sum, t) => sum + t.amount, 0)
          }
        }
      });
    } catch (error) {
      console.error('Get income expense report error:', error);
      res.status(500).json({ error: 'Failed to get report' });
    }
  }
);

export default router;

