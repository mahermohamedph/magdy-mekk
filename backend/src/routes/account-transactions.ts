/**
 * Account Transactions Routes
 * API endpoints for managing account transactions
 */

import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { accountTransactions, paymentMethods } from '../db/schema/payment-methods.js';
import { authenticate, AuthRequest, authorize } from '../middleware/auth.js';
import { eq, desc, and, gte, lte, sql } from 'drizzle-orm';
import { z } from 'zod';
import dayjs from 'dayjs';

const router = Router();

// =====================================================
// Helper: Generate Transaction Code
// =====================================================
function generateTransactionCode(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');

  // Get last transaction code for this month
  const result = db
    .select({ maxId: sql<number>`MAX(id)` })
    .from(accountTransactions)
    .get();

  const sequence = (result?.maxId || 0) + 1;

  return `TXN-${year}${month}-${String(sequence).padStart(4, '0')}`;
}

// =====================================================
// POST /api/account-transactions
// Create new transaction (manual adjustment)
// =====================================================
router.post(
  '/',
  authenticate,
  authorize('payments', 'create'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { paymentMethodId, type, amount, description, notes, transactionDate } = req.body;

      if (!paymentMethodId || !type || !amount || !description) {
        res.status(400).json({
          success: false,
          error: 'البيانات المطلوبة: paymentMethodId, type, amount, description',
        });
        return;
      }

      // Get current balance
      const method = await db.select().from(paymentMethods).where(eq(paymentMethods.id, paymentMethodId)).get();

      if (!method) {
        res.status(404).json({
          success: false,
          error: 'طريقة الدفع غير موجودة',
        });
        return;
      }

      const balanceBefore = method.currentBalance;
      const balanceAfter = type === 'in' ? balanceBefore + amount : balanceBefore - amount;

      if (balanceAfter < 0) {
        res.status(400).json({
          success: false,
          error: 'الرصيد غير كافٍ',
        });
        return;
      }

      // Generate transaction code
      const transactionCode = generateTransactionCode();

      // Insert transaction
      const [transaction] = await db
        .insert(accountTransactions)
        .values({
          transactionCode,
          paymentMethodId,
          type,
          amount,
          balanceBefore,
          balanceAfter,
          referenceType: 'adjustment',
          description,
          notes,
          transactionDate: transactionDate || new Date().toISOString(),
          createdBy: req.user?.id,
        })
        .returning();

      // Update payment method balance
      await db
        .update(paymentMethods)
        .set({
          currentBalance: balanceAfter,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(paymentMethods.id, paymentMethodId));

      res.status(201).json({
        success: true,
        message: 'تم تسجيل المعاملة بنجاح',
        data: transaction,
      });
    } catch (error: any) {
      console.error('Error creating transaction:', error);
      res.status(500).json({
        success: false,
        error: 'فشل تسجيل المعاملة',
      });
    }
  }
);

// =====================================================
// GET /api/account-transactions
// Get all transactions with filters
// =====================================================
router.get(
  '/',
  authenticate,
  authorize('payments', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { paymentMethodId, type, referenceType, startDate, endDate, from, to, page = 1, pageSize = 50 } = req.query;
      
      // Support both 'from/to' and 'startDate/endDate' parameter names
      const actualStartDate = startDate || from;
      const actualEndDate = endDate || to;

      let query = db.select().from(accountTransactions);
      const conditions = [];

      if (paymentMethodId) {
        conditions.push(eq(accountTransactions.paymentMethodId, parseInt(paymentMethodId as string)));
      }

      if (type) {
        conditions.push(eq(accountTransactions.type, type as string));
      }

      if (referenceType) {
        conditions.push(eq(accountTransactions.referenceType, referenceType as string));
      }

      // ✅ Date filtering with smart timezone handling
      if (actualStartDate) {
        // Start of day (00:00:00)
        const startDateStr = `${actualStartDate}T00:00:00.000Z`;
        conditions.push(gte(accountTransactions.transactionDate, startDateStr));
        console.log(`📅 Filter startDate: ${actualStartDate} → ${startDateStr}`);
      }

      if (actualEndDate) {
        // End of day (23:59:59)
        const endDateStr = `${actualEndDate}T23:59:59.999Z`;
        conditions.push(lte(accountTransactions.transactionDate, endDateStr));
        console.log(`📅 Filter endDate: ${actualEndDate} → ${endDateStr}`);
      }

      if (conditions.length > 0) {
        query = query.where(and(...conditions)) as any;
      }

      const offset = (parseInt(page as string) - 1) * parseInt(pageSize as string);
      const transactions = await query
        .orderBy(desc(accountTransactions.transactionDate), desc(accountTransactions.id))
        .limit(parseInt(pageSize as string))
        .offset(offset)
        .all();

      // Get payment method names
      const transactionsWithMethods = await Promise.all(
        transactions.map(async (transaction) => {
          const method = await db
            .select()
            .from(paymentMethods)
            .where(eq(paymentMethods.id, transaction.paymentMethodId))
            .get();

          return {
            ...transaction,
            paymentMethodName: method?.name || 'غير محدد',
            paymentMethodType: method?.type || 'other',
          };
        })
      );

      res.json({
        success: true,
        data: transactionsWithMethods,
        pagination: {
          page: parseInt(page as string),
          pageSize: parseInt(pageSize as string),
        },
      });
    } catch (error: any) {
      console.error('Error fetching transactions:', error);
      res.status(500).json({
        success: false,
        error: 'فشل جلب المعاملات',
      });
    }
  }
);

// =====================================================
// GET /api/account-transactions/stats
// Get transactions statistics
// =====================================================
router.get(
  '/stats',
  authenticate,
  authorize('payments', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { startDate, endDate, paymentMethodId } = req.query;

      const conditions = [];

      // ✅ Date filtering with smart timezone handling
      if (startDate) {
        // Start of day (00:00:00)
        const startDateStr = `${startDate}T00:00:00.000Z`;
        conditions.push(gte(accountTransactions.transactionDate, startDateStr));
      }

      if (endDate) {
        // End of day (23:59:59)
        const endDateStr = `${endDate}T23:59:59.999Z`;
        conditions.push(lte(accountTransactions.transactionDate, endDateStr));
      }

      if (paymentMethodId) {
        conditions.push(eq(accountTransactions.paymentMethodId, parseInt(paymentMethodId as string)));
      }

      let query = db.select().from(accountTransactions);

      if (conditions.length > 0) {
        query = query.where(and(...conditions)) as any;
      }

      const transactions = await query.all();

      const stats = {
        totalIn: transactions.filter(t => t.type === 'in').reduce((sum, t) => sum + t.amount, 0),
        totalOut: transactions.filter(t => t.type === 'out').reduce((sum, t) => sum + t.amount, 0),
        netFlow: 0,
        transactionsCount: transactions.length,
        byReferenceType: {
          booking: transactions.filter(t => t.referenceType === 'booking').reduce((sum, t) => sum + t.amount, 0),
          cancellation: transactions.filter(t => t.referenceType === 'cancellation').reduce((sum, t) => sum + t.amount, 0),
          expense: transactions.filter(t => t.referenceType === 'expense').reduce((sum, t) => sum + t.amount, 0),
          transfer: transactions.filter(t => t.referenceType === 'transfer').reduce((sum, t) => sum + t.amount, 0),
          adjustment: transactions.filter(t => t.referenceType === 'adjustment').reduce((sum, t) => sum + t.amount, 0),
        },
      };

      stats.netFlow = stats.totalIn - stats.totalOut;

      res.json({
        success: true,
        data: stats,
      });
    } catch (error: any) {
      console.error('Error fetching transaction stats:', error);
      res.status(500).json({
        success: false,
        error: 'فشل جلب إحصائيات المعاملات',
      });
    }
  }
);

export default router;

