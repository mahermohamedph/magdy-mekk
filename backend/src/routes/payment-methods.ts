/**
 * Payment Methods Routes
 * API endpoints for managing company payment methods
 */

import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { paymentMethods, accountTransactions } from '../db/schema/payment-methods.js';
import { authenticate, AuthRequest, authorize } from '../middleware/auth.js';
import { eq, desc, and, gte, lte } from 'drizzle-orm';
import { z } from 'zod';

const router = Router();

// =====================================================
// Validation Schemas
// =====================================================
const paymentMethodSchema = z.object({
  name: z.string().min(1, 'اسم طريقة الدفع مطلوب'),
  type: z.enum(['cash', 'instapay', 'vodafone_cash', 'bank_transfer', 'credit_card', 'other']),
  accountNumber: z.string().optional(),
  accountHolderName: z.string().optional(),
  bankName: z.string().optional(),
  branchName: z.string().optional(),
  iban: z.string().optional(),
  swiftCode: z.string().optional(),
  initialBalance: z.number().default(0),
  currentBalance: z.number().default(0),
  isActive: z.boolean().default(true),
  isPrimary: z.boolean().default(false),
  allowBookingPayments: z.boolean().default(true),
  allowRefunds: z.boolean().default(true),
  description: z.string().optional(),
  notes: z.string().optional(),
});

const accountTransactionSchema = z.object({
  paymentMethodId: z.number(),
  type: z.enum(['in', 'out']),
  amount: z.number().positive(),
  referenceType: z.enum(['booking', 'cancellation', 'expense', 'transfer', 'adjustment']),
  referenceId: z.number().optional(),
  description: z.string().min(1),
  notes: z.string().optional(),
  transactionDate: z.string(),
});

// =====================================================
// Helper: Generate Transaction Code
// =====================================================
function generateTransactionCode(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');

  // Get last transaction for this month
  const lastTransaction = db
    .select()
    .from(accountTransactions)
    .where(eq(accountTransactions.transactionCode, `TXN-${year}${month}-%`))
    .orderBy(desc(accountTransactions.id))
    .limit(1)
    .get();

  let sequence = 1;
  if (lastTransaction) {
    const lastCode = lastTransaction.transactionCode;
    const lastSequence = parseInt(lastCode.split('-')[2]);
    sequence = lastSequence + 1;
  }

  return `TXN-${year}${month}-${String(sequence).padStart(4, '0')}`;
}

// =====================================================
// GET /api/payment-methods
// Get all payment methods
// =====================================================
router.get(
  '/',
  authenticate,
  authorize('payments', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { active } = req.query;

      let query = db.select().from(paymentMethods);

      if (active === 'true') {
        query = query.where(eq(paymentMethods.isActive, true)) as any;
      }

      const methods = await query.orderBy(desc(paymentMethods.isPrimary), paymentMethods.name);

      res.json({
        success: true,
        data: methods,
      });
    } catch (error: any) {
      console.error('Error fetching payment methods:', error);
      console.error('Error details:', error.message, error.stack);
      res.status(500).json({
        success: false,
        error: 'فشل جلب طرق الدفع',
        details: error.message,
      });
    }
  }
);

// =====================================================
// GET /api/payment-methods/balances
// Get payment methods balances summary
// =====================================================
router.get(
  '/balances',
  authenticate,
  authorize('payments', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const methods = await db.select().from(paymentMethods).where(eq(paymentMethods.isActive, true)).all();

      const summary = methods.reduce((acc: any, method) => {
        acc.totalBalance = (acc.totalBalance || 0) + method.currentBalance;

        // Group by type
        if (method.type === 'cash') {
          acc.cash = (acc.cash || 0) + method.currentBalance;
        } else if (method.type === 'instapay') {
          acc.instapay = (acc.instapay || 0) + method.currentBalance;
        } else if (method.type === 'vodafone_cash') {
          acc.vodafoneCash = (acc.vodafoneCash || 0) + method.currentBalance;
        } else if (method.type === 'bank_transfer') {
          acc.bankTransfer = (acc.bankTransfer || 0) + method.currentBalance;
        } else if (method.type === 'credit_card') {
          acc.creditCard = (acc.creditCard || 0) + method.currentBalance;
        } else {
          acc.other = (acc.other || 0) + method.currentBalance;
        }

        return acc;
      }, {
        totalBalance: 0,
        cash: 0,
        instapay: 0,
        vodafoneCash: 0,
        bankTransfer: 0,
        creditCard: 0,
        other: 0
      });

      res.json({
        success: true,
        data: summary,
      });
    } catch (error: any) {
      console.error('Error fetching payment methods balances:', error);
      console.error('Error details:', error.message, error.stack);
      res.status(500).json({
        success: false,
        error: 'فشل جلب أرصدة طرق الدفع',
        details: error.message,
      });
    }
  }
);

// =====================================================
// GET /api/payment-methods/:id
// Get single payment method with transactions
// =====================================================
router.get(
  '/:id',
  authenticate,
  authorize('payments', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const id = parseInt(req.params.id);

      const method = await db.select().from(paymentMethods).where(eq(paymentMethods.id, id)).get();

      if (!method) {
        res.status(404).json({
          success: false,
          error: 'طريقة الدفع غير موجودة',
        });
        return;
      }

      // Get recent transactions
      const transactions = await db
        .select()
        .from(accountTransactions)
        .where(eq(accountTransactions.paymentMethodId, id))
        .orderBy(desc(accountTransactions.transactionDate))
        .limit(50);

      res.json({
        success: true,
        data: {
          method,
          transactions,
        },
      });
    } catch (error: any) {
      console.error('Error fetching payment method:', error);
      res.status(500).json({
        success: false,
        error: 'فشل جلب طريقة الدفع',
      });
    }
  }
);

// =====================================================
// POST /api/payment-methods
// Create new payment method
// =====================================================
router.post(
  '/',
  authenticate,
  authorize('payments', 'create'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const data = paymentMethodSchema.parse(req.body);

      // If setting as primary, unset other primary methods
      if (data.isPrimary) {
        await db.update(paymentMethods).set({ isPrimary: false }).where(eq(paymentMethods.isPrimary, true));
      }

      const [newMethod] = await db
        .insert(paymentMethods)
        .values({
          name: data.name,
          type: data.type,
          accountNumber: data.accountNumber,
          accountHolderName: data.accountHolderName,
          bankName: data.bankName,
          branchName: data.branchName,
          iban: data.iban,
          swiftCode: data.swiftCode,
          initialBalance: data.initialBalance,
          currentBalance: data.initialBalance, // ✅ الرصيد الحالي = الرصيد الافتتاحي عند الإنشاء
          isActive: data.isActive,
          isPrimary: data.isPrimary,
          allowBookingPayments: data.allowBookingPayments,
          allowRefunds: data.allowRefunds,
          description: data.description,
          notes: data.notes,
        })
        .returning();

      // 🔥 SMART: تسجيل الرصيد الافتتاحي تلقائياً في account_transactions
      if (data.initialBalance && data.initialBalance > 0) {
        console.log(`💰 Recording initial balance: ${data.initialBalance} ج for ${data.name}`);

        try {
          const { createTransaction } = await import('../services/booking-financial.js');

          await createTransaction({
            paymentMethodId: newMethod.id,
            type: 'in',
            amount: data.initialBalance,
            referenceType: 'manual',
            referenceId: undefined,
            description: `رصيد افتتاحي - ${data.name}`,
            notes: 'تم إضافة هذه المعاملة تلقائياً عند إنشاء الحساب',
            transactionDate: new Date().toISOString(),
            createdBy: req.user?.id,
          });

          console.log(`✅ Initial balance transaction created successfully`);
        } catch (error) {
          console.error('❌ Failed to create initial balance transaction:', error);
          // نكمل بدون فشل - يمكن إضافة المعاملة لاحقاً
        }
      }

      res.status(201).json({
        success: true,
        message: 'تم إنشاء طريقة الدفع بنجاح',
        data: newMethod,
      });
    } catch (error: any) {
      console.error('Error creating payment method:', error);

      if (error instanceof z.ZodError) {
        res.status(400).json({
          success: false,
          error: error.errors[0].message,
        });
        return;
      }

      res.status(500).json({
        success: false,
        error: 'فشل إنشاء طريقة الدفع',
      });
    }
  }
);

// =====================================================
// PUT /api/payment-methods/:id
// Update payment method
// =====================================================
router.put(
  '/:id',
  authenticate,
  authorize('payments', 'update'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const id = parseInt(req.params.id);
      const data = paymentMethodSchema.partial().parse(req.body);

      // If setting as primary, unset other primary methods
      if (data.isPrimary) {
        await db.update(paymentMethods).set({ isPrimary: false }).where(eq(paymentMethods.isPrimary, true));
      }

      const [updated] = await db
        .update(paymentMethods)
        .set({
          ...data,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(paymentMethods.id, id))
        .returning();

      if (!updated) {
        res.status(404).json({
          success: false,
          error: 'طريقة الدفع غير موجودة',
        });
        return;
      }

      res.json({
        success: true,
        message: 'تم تحديث طريقة الدفع بنجاح',
        data: updated,
      });
    } catch (error: any) {
      console.error('Error updating payment method:', error);
      res.status(500).json({
        success: false,
        error: 'فشل تحديث طريقة الدفع',
      });
    }
  }
);

// =====================================================
// DELETE /api/payment-methods/:id
// Delete payment method (soft delete - set inactive)
// =====================================================
router.delete(
  '/:id',
  authenticate,
  authorize('payments', 'delete'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const id = parseInt(req.params.id);

      // Check if method has transactions
      const hasTransactions = await db
        .select()
        .from(accountTransactions)
        .where(eq(accountTransactions.paymentMethodId, id))
        .limit(1)
        .get();

      if (hasTransactions) {
        // Soft delete - just deactivate
        await db.update(paymentMethods).set({ isActive: false }).where(eq(paymentMethods.id, id));

        res.json({
          success: true,
          message: 'تم إلغاء تفعيل طريقة الدفع (لا يمكن حذفها لوجود معاملات)',
        });
      } else {
        // Hard delete
        await db.delete(paymentMethods).where(eq(paymentMethods.id, id));

        res.json({
          success: true,
          message: 'تم حذف طريقة الدفع بنجاح',
        });
      }
    } catch (error: any) {
      console.error('Error deleting payment method:', error);
      res.status(500).json({
        success: false,
        error: 'فشل حذف طريقة الدفع',
      });
    }
  }
);

// =====================================================
// GET /api/payment-methods/balances/summary
// Get balances summary
// =====================================================
router.get(
  '/balances/summary',
  authenticate,
  authorize('payments', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      console.log('📊 GET /balances/summary - Fetching payment methods...');
      const methods = await db.select().from(paymentMethods).where(eq(paymentMethods.isActive, true));
      console.log(`✅ Found ${methods.length} active payment methods:`);
      methods.forEach(m => {
        console.log(`   - ${m.name}: ${m.currentBalance} ج (type: ${m.type})`);
      });

      const summary = {
        totalBalance: methods.reduce((sum, m) => sum + m.currentBalance, 0),
        cash: methods.filter(m => m.type === 'cash').reduce((sum, m) => sum + m.currentBalance, 0),
        instapay: methods.filter(m => m.type === 'instapay').reduce((sum, m) => sum + m.currentBalance, 0),
        vodafoneCash: methods.filter(m => m.type === 'vodafone_cash').reduce((sum, m) => sum + m.currentBalance, 0),
        bankTransfer: methods.filter(m => m.type === 'bank_transfer').reduce((sum, m) => sum + m.currentBalance, 0),
        other: methods.filter(m => m.type === 'other' || m.type === 'credit_card').reduce((sum, m) => sum + m.currentBalance, 0),
        byMethod: methods.map(m => ({
          id: m.id,
          name: m.name,
          type: m.type,
          balance: m.currentBalance,
        })),
      };

      console.log(`📈 Summary calculated:`, {
        totalBalance: summary.totalBalance,
        cash: summary.cash,
        instapay: summary.instapay,
        vodafoneCash: summary.vodafoneCash,
        bankTransfer: summary.bankTransfer,
      });

      res.json({
        success: true,
        data: summary,
      });
    } catch (error: any) {
      console.error('❌ Error fetching balances summary:', error);
      res.status(500).json({
        success: false,
        error: 'فشل جلب ملخص الأرصدة',
      });
    }
  }
);

export default router;

