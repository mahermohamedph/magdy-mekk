/**
 * Accounting Routes - نظام محاسبي متكامل وذكي
 */

import { Router, Response } from 'express';
import { db } from '../db/index.js';
import {
  generalLedger,
  journalEntries,
  journalEntryLines,
  chartOfAccounts,
  bankStatements,
  bankStatementLines,
  cashFlow,
  financialReports
} from '../db/schema/accounting.js';
import { paymentMethods, accountTransactions } from '../db/schema/payment-methods.js';
import { eq, and, gte, lte, desc, asc, sql, like, or } from 'drizzle-orm';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';
import { accountingService } from '../services/accounting-service.js';
import { z } from 'zod';
import { validate } from '../middleware/validation.js';
import dayjs from 'dayjs';

const router = Router();

/**
 * كشف حساب بنكي/خزنة تفصيلي
 */
router.get('/bank-statement/:paymentMethodId',
  authenticate,
  authorize('treasury', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { paymentMethodId } = req.params;
      const { from, to } = req.query;

      const fromDate = from as string || dayjs().subtract(30, 'days').format('YYYY-MM-DD');
      const toDate = to as string || dayjs().format('YYYY-MM-DD');

      const statement = await accountingService.getDetailedStatement(
        parseInt(paymentMethodId),
        fromDate,
        toDate
      );

      res.json({ success: true, data: statement });
    } catch (error) {
      console.error('Get bank statement error:', error);
      res.status(500).json({ error: 'Failed to get bank statement' });
    }
  }
);

/**
 * كشف حساب شامل لكل الحسابات
 */
router.get('/comprehensive-statement',
  authenticate,
  authorize('treasury', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { from, to, type } = req.query;

      const fromDate = from as string || dayjs().subtract(30, 'days').format('YYYY-MM-DD');
      const toDate = to as string || dayjs().format('YYYY-MM-DD');

      // Get all payment methods
      const methods = await db
        .select()
        .from(paymentMethods)
        .where(type ? eq(paymentMethods.type, type as string) : undefined)
        .all();

      // Get statement for each method
      const statements = await Promise.all(
        methods.map(async (method) => {
          const transactions = await db
            .select({
              id: accountTransactions.id,
              date: accountTransactions.createdAt,
              code: accountTransactions.transactionCode,
              type: accountTransactions.type,
              description: accountTransactions.description,
              debit: sql`CASE WHEN ${accountTransactions.type} = 'in' THEN ${accountTransactions.amount} ELSE NULL END`.as('debit'),
              credit: sql`CASE WHEN ${accountTransactions.type} = 'out' THEN ${accountTransactions.amount} ELSE NULL END`.as('credit'),
              balance: accountTransactions.balanceAfter,
              referenceType: accountTransactions.referenceType,
              referenceCode: sql`''`.as('referenceCode'),
            })
            .from(accountTransactions)
            .where(
              and(
                eq(accountTransactions.paymentMethodId, method.id),
                gte(accountTransactions.createdAt, fromDate),
                lte(accountTransactions.createdAt, toDate)
              )
            )
            .orderBy(desc(accountTransactions.createdAt))
            .limit(100)
            .all();

          const totalIn = transactions.reduce((sum, t) => sum + (Number(t.debit) || 0), 0);
          const totalOut = transactions.reduce((sum, t) => sum + (Number(t.credit) || 0), 0);

          return {
            method: {
              id: method.id,
              name: method.name,
              type: method.type,
              currentBalance: method.currentBalance || 0,
            },
            summary: {
              totalIn,
              totalOut,
              netMovement: totalIn - totalOut,
              transactionCount: transactions.length,
            },
            recentTransactions: transactions.slice(0, 5),
          };
        })
      );

      // Calculate totals
      const totals = statements.reduce(
        (acc, s) => ({
          totalBalance: acc.totalBalance + (s.method.currentBalance || 0),
          totalIn: acc.totalIn + s.summary.totalIn,
          totalOut: acc.totalOut + s.summary.totalOut,
          totalTransactions: acc.totalTransactions + s.summary.transactionCount,
        }),
        { totalBalance: 0, totalIn: 0, totalOut: 0, totalTransactions: 0 }
      );

      res.json({
        success: true,
        data: {
          period: { from: fromDate, to: toDate },
          totals,
          statements,
        },
      });
    } catch (error) {
      console.error('Get comprehensive statement error:', error);
      res.status(500).json({ error: 'Failed to get comprehensive statement' });
    }
  }
);

/**
 * دفتر الأستاذ العام - يستخدم account_transactions
 */
router.get('/general-ledger',
  authenticate,
  authorize('treasury', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { from, to, accountType, accountCategory, search, page = 1, limit = 50 } = req.query;

      const offset = (parseInt(page as string) - 1) * parseInt(limit as string);

      let conditions: any[] = [];

      if (from) conditions.push(gte(accountTransactions.createdAt, from as string));
      if (to) conditions.push(lte(accountTransactions.createdAt, to as string));
      if (search) {
        conditions.push(
          or(
            like(accountTransactions.description, `%${search}%`),
            like(accountTransactions.transactionCode, `%${search}%`)
          )
        );
      }

      // Get transactions and format as ledger entries
      const transactions = await db
        .select({
          id: accountTransactions.id,
          entryDate: accountTransactions.createdAt,
          entryCode: accountTransactions.transactionCode,
          entryType: accountTransactions.type,
          accountCode: sql`'1110'`.as('accountCode'),
          accountName: sql`'النقدية'`.as('accountName'),
          accountType: sql`'asset'`.as('accountType'),
          debit: sql`CASE WHEN ${accountTransactions.type} = 'in' THEN ${accountTransactions.amount} ELSE NULL END`.as('debit'),
          credit: sql`CASE WHEN ${accountTransactions.type} = 'out' THEN ${accountTransactions.amount} ELSE NULL END`.as('credit'),
          balance: accountTransactions.balanceAfter,
          description: accountTransactions.description,
          referenceType: accountTransactions.referenceType,
          referenceId: accountTransactions.referenceId,
          referenceCode: sql`''`.as('referenceCode'),
          paymentMethodId: accountTransactions.paymentMethodId,
        })
        .from(accountTransactions)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(accountTransactions.createdAt), desc(accountTransactions.id))
        .limit(parseInt(limit as string))
        .offset(offset)
        .all();

      const entries = transactions;

      // Get total count
      const countResult = await db
        .select({ count: sql`count(*)` })
        .from(accountTransactions)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .get();

      const totalCount = countResult?.count || 0;

      res.json({
        success: true,
        data: {
          entries,
          pagination: {
            page: parseInt(page as string),
            limit: parseInt(limit as string),
            total: totalCount,
            pages: Math.ceil(Number(totalCount) / parseInt(limit as string)),
          },
        },
      });
    } catch (error) {
      console.error('Get general ledger error:', error);
      res.status(500).json({ error: 'Failed to get general ledger' });
    }
  }
);

/**
 * القيود اليومية - يستخدم account_transactions
 */
router.get('/journal-entries',
  authenticate,
  authorize('treasury', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { from, to, page = 1, limit = 50 } = req.query;

      const fromDate = from as string || dayjs().subtract(30, 'days').format('YYYY-MM-DD');
      const toDate = to as string || dayjs().format('YYYY-MM-DD');
      const offset = (parseInt(page as string) - 1) * parseInt(limit as string);

      // Get transactions and format as journal entries
      const transactions = await db
        .select({
          id: accountTransactions.id,
          entryNumber: accountTransactions.transactionCode,
          entryDate: accountTransactions.createdAt,
          entryType: accountTransactions.type,
          description: accountTransactions.description,
          referenceType: accountTransactions.referenceType,
          referenceId: accountTransactions.referenceId,
          totalDebit: sql`CASE WHEN ${accountTransactions.type} = 'in' THEN ${accountTransactions.amount} ELSE 0 END`.as('totalDebit'),
          totalCredit: sql`CASE WHEN ${accountTransactions.type} = 'out' THEN ${accountTransactions.amount} ELSE 0 END`.as('totalCredit'),
          isBalanced: sql`1`.as('isBalanced'),
          isPosted: sql`1`.as('isPosted'),
          createdBy: accountTransactions.createdBy,
          paymentMethodId: accountTransactions.paymentMethodId,
        })
        .from(accountTransactions)
        .where(
          and(
            gte(accountTransactions.createdAt, fromDate),
            lte(accountTransactions.createdAt, toDate)
          )
        )
        .orderBy(desc(accountTransactions.createdAt))
        .limit(parseInt(limit as string))
        .offset(offset)
        .all();

      // Get payment methods for names
      const paymentMethodsData = await db.select().from(paymentMethods).all();
      const methodsMap = paymentMethodsData.reduce((acc: any, m) => {
        acc[m.id] = m.name;
        return acc;
      }, {});

      // Format entries with lines
      const entries = transactions.map((t: any) => ({
        ...t,
        lines: [
          {
            accountCode: '1110',
            accountName: methodsMap[t.paymentMethodId] || 'النقدية',
            debit: Number(t.totalDebit) || null,
            credit: Number(t.totalCredit) || null,
            description: t.description,
          }
        ]
      }));

      res.json({
        success: true,
        data: entries,
      });
    } catch (error) {
      console.error('Get journal entries error:', error);
      res.status(500).json({ error: 'Failed to get journal entries' });
    }
  }
);

/**
 * إنشاء قيد يومية
 */
const createJournalEntrySchema = z.object({
  description: z.string().min(3),
  entries: z.array(z.object({
    accountCode: z.string(),
    accountName: z.string(),
    debit: z.number().optional(),
    credit: z.number().optional(),
    description: z.string().optional(),
  })).min(2),
});

router.post('/journal-entries',
  authenticate,
  authorize('treasury', 'create'),
  validate(createJournalEntrySchema),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { description, entries } = req.body;

      const journalEntryId = await accountingService.createJournalEntry(
        entries,
        description,
        req.user!.id
      );

      res.status(201).json({
        success: true,
        data: { id: journalEntryId },
        message: 'تم إنشاء القيد اليومي بنجاح',
      });
    } catch (error: any) {
      console.error('Create journal entry error:', error);
      res.status(400).json({ error: error.message || 'Failed to create journal entry' });
    }
  }
);

/**
 * التقارير المالية
 */
router.get('/financial-reports/:type',
  authenticate,
  authorize('treasury', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { type } = req.params;
      const { from, to } = req.query;

      const fromDate = from as string || dayjs().startOf('month').format('YYYY-MM-DD');
      const toDate = to as string || dayjs().format('YYYY-MM-DD');

      const report = await accountingService.generateFinancialReport(
        type as any,
        fromDate,
        toDate,
        req.user!.id
      );

      res.json({ success: true, data: report });
    } catch (error) {
      console.error('Generate financial report error:', error);
      res.status(500).json({ error: 'Failed to generate financial report' });
    }
  }
);

/**
 * التدفق النقدي
 */
router.get('/cash-flow',
  authenticate,
  authorize('treasury', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { from, to, flowType, groupBy = 'category' } = req.query;

      const fromDate = from as string || dayjs().subtract(30, 'days').format('YYYY-MM-DD');
      const toDate = to as string || dayjs().format('YYYY-MM-DD');

      let conditions: any[] = [
        gte(cashFlow.flowDate, fromDate),
        lte(cashFlow.flowDate, toDate),
      ];

      if (flowType) conditions.push(eq(cashFlow.flowType, flowType as string));

      // Use accountTransactions instead of cashFlow table
      const transactions = await db
        .select({
          type: accountTransactions.type,
          paymentMethodId: accountTransactions.paymentMethodId,
          totalAmount: sql`SUM(${accountTransactions.amount})`,
          count: sql`COUNT(*)`,
        })
        .from(accountTransactions)
        .where(
          and(
            gte(accountTransactions.createdAt, fromDate),
            lte(accountTransactions.createdAt, toDate)
          )
        )
        .groupBy(accountTransactions.type, accountTransactions.paymentMethodId)
        .all();

      // Convert to cash flow format
      const flows = transactions.map((t: any) => ({
        flowType: t.type === 'in' ? 'revenue' : 'expense',
        flowCategory: t.type === 'in' ? 'إيرادات' : 'مصروفات',
        direction: t.type === 'in' ? 'inflow' : 'outflow',
        totalAmount: t.totalAmount,
        count: t.count,
      }));

      // Group by type
      const grouped = flows.reduce((acc: any, flow) => {
        if (!acc[flow.flowType]) {
          acc[flow.flowType] = {
            inflow: 0,
            outflow: 0,
            categories: {},
          };
        }

        if (flow.direction === 'inflow') {
          acc[flow.flowType].inflow += Number(flow.totalAmount);
        } else {
          acc[flow.flowType].outflow += Number(flow.totalAmount);
        }

        if (!acc[flow.flowType].categories[flow.flowCategory]) {
          acc[flow.flowType].categories[flow.flowCategory] = {
            inflow: 0,
            outflow: 0,
            count: 0,
          };
        }

        acc[flow.flowType].categories[flow.flowCategory][flow.direction] += Number(flow.totalAmount);
        acc[flow.flowType].categories[flow.flowCategory].count += Number(flow.count);

        return acc;
      }, {});

      // Calculate totals
      const totals = {
        totalInflow: flows.filter(f => f.direction === 'inflow').reduce((sum, f) => sum + Number(f.totalAmount), 0),
        totalOutflow: flows.filter(f => f.direction === 'outflow').reduce((sum, f) => sum + Number(f.totalAmount), 0),
        netCashFlow: 0,
      };
      totals.netCashFlow = totals.totalInflow - totals.totalOutflow;

      res.json({
        success: true,
        data: {
          period: { from: fromDate, to: toDate },
          totals,
          byType: grouped,
        },
      });
    } catch (error) {
      console.error('Get cash flow error:', error);
      res.status(500).json({ error: 'Failed to get cash flow' });
    }
  }
);

/**
 * كشف حساب معين
 */
router.get('/account-statement/:accountId',
  authenticate,
  authorize('treasury', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { accountId } = req.params;
      const { from, to } = req.query;

      const fromDate = from as string || dayjs().subtract(30, 'days').format('YYYY-MM-DD');
      const toDate = to as string || dayjs().format('YYYY-MM-DD');

      // Get payment method details
      const account = await db
        .select()
        .from(paymentMethods)
        .where(eq(paymentMethods.id, parseInt(accountId)))
        .get();

      if (!account) {
        res.status(404).json({ error: 'الحساب غير موجود' });
        return;
      }

      // ✅ الرصيد الافتتاحي من الحساب نفسه
      const openingBalance = Number(account.initialBalance) || 0;

      console.log('💰 Opening Balance from Account:', openingBalance);
      console.log('📊 Account Current Balance:', account.currentBalance);

      // Get transactions in the period
      const transactions = await db
        .select({
          id: accountTransactions.id,
          date: accountTransactions.createdAt,
          code: accountTransactions.transactionCode,
          type: accountTransactions.type,
          description: accountTransactions.description,
          amount: accountTransactions.amount,
          debit: sql`CASE WHEN ${accountTransactions.type} = 'in' THEN ${accountTransactions.amount} ELSE NULL END`.as('debit'),
          credit: sql`CASE WHEN ${accountTransactions.type} = 'out' THEN ${accountTransactions.amount} ELSE NULL END`.as('credit'),
          balance: accountTransactions.balanceAfter,
          referenceType: accountTransactions.referenceType,
          referenceId: accountTransactions.referenceId,
        })
        .from(accountTransactions)
        .where(
          and(
            eq(accountTransactions.paymentMethodId, parseInt(accountId)),
            gte(accountTransactions.createdAt, fromDate),
            lte(accountTransactions.createdAt, toDate)
          )
        )
        .orderBy(asc(accountTransactions.createdAt))
        .all();

      // ✅ استثناء معاملة الرصيد الافتتاحي من الحساب
      // (لأنه محسوب بالفعل في initialBalance)
      const actualTransactions = transactions.filter(t =>
        t.referenceType !== 'initial_balance' &&
        !t.description?.includes('رصيد افتتاحي')
      );

      // ✅ حساب المدين والدائن بدقة (بدون معاملة الافتتاحي)
      const totalIn = actualTransactions.reduce((sum, t) => sum + (Number(t.debit) || 0), 0);
      const totalOut = actualTransactions.reduce((sum, t) => sum + (Number(t.credit) || 0), 0);

      console.log('📊 Transactions:', {
        total: transactions.length,
        actual: actualTransactions.length,
        totalIn,
        totalOut
      });

      // ✅ الرصيد الختامي = الرصيد الافتتاحي + المدين - الدائن
      const closingBalance = openingBalance + totalIn - totalOut;

      // ✅ فحص دقة الحسابات
      console.log('🔍 Verification:');
      console.log('   Opening Balance:', openingBalance);
      console.log('   Total Debit (In):', totalIn);
      console.log('   Total Credit (Out):', totalOut);
      console.log('   Calculated Closing:', closingBalance);
      console.log('   Account Current Balance:', account.currentBalance);
      console.log('   Match:', closingBalance === account.currentBalance ? '✅' : '⚠️');

      // إذا كان آخر معاملة موجودة، نتأكد من صحة الرصيد
      if (transactions.length > 0) {
        const lastTransaction = transactions[transactions.length - 1];
        console.log('   Last Transaction Balance:', lastTransaction.balance);
        console.log('   Balance Match:', lastTransaction.balance === closingBalance ? '✅' : '⚠️');
      }

      const summary = {
        openingBalance,
        totalIn,
        totalOut,
        closingBalance,
      };

      res.json({
        success: true,
        data: {
          account: {
            id: account.id,
            name: account.name,
            type: account.type,
            currentBalance: account.currentBalance || 0,
          },
          summary,
          transactions: actualTransactions, // ✅ نعرض المعاملات الفعلية فقط (بدون الافتتاحي)
        },
      });
    } catch (error) {
      console.error('Get account statement error:', error);
      res.status(500).json({ error: 'Failed to get account statement' });
    }
  }
);

/**
 * دليل الحسابات
 */
router.get('/chart-of-accounts',
  authenticate,
  authorize('treasury', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { type, level, isActive = true } = req.query;

      let conditions: any[] = [];

      if (type) conditions.push(eq(chartOfAccounts.accountType, type as string));
      if (level) conditions.push(eq(chartOfAccounts.level, parseInt(level as string)));
      if (isActive !== undefined) {
        const activeValue = isActive === 'true' || isActive === true ? 1 : 0;
        conditions.push(eq(chartOfAccounts.isActive, activeValue));
      }

      const accounts = await db
        .select()
        .from(chartOfAccounts)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(asc(chartOfAccounts.accountCode))
        .all();

      // Build hierarchy
      const hierarchy = accounts.reduce((acc: any, account) => {
        if (!account.parentAccountCode) {
          acc[account.accountCode] = {
            ...account,
            children: [],
          };
        }
        return acc;
      }, {});

      // Add children
      accounts.forEach(account => {
        if (account.parentAccountCode && hierarchy[account.parentAccountCode]) {
          hierarchy[account.parentAccountCode].children.push(account);
        }
      });

      res.json({
        success: true,
        data: {
          accounts,
          hierarchy: Object.values(hierarchy),
        },
      });
    } catch (error) {
      console.error('Get chart of accounts error:', error);
      res.status(500).json({ error: 'Failed to get chart of accounts' });
    }
  }
);

/**
 * إضافة حساب جديد
 */
const createAccountSchema = z.object({
  accountCode: z.string().min(1),
  accountName: z.string().min(1),
  accountNameEn: z.string().optional(),
  parentAccountCode: z.string().optional(),
  level: z.number().int().min(1).max(3),
  accountType: z.enum(['asset', 'liability', 'equity', 'revenue', 'expense']),
  accountCategory: z.string(),
  normalBalance: z.enum(['debit', 'credit']),
  openingBalance: z.number().optional(),
  description: z.string().optional(),
});

router.post('/chart-of-accounts',
  authenticate,
  authorize('treasury', 'create'),
  validate(createAccountSchema),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const accountData = req.body;

      const result = await db.insert(chartOfAccounts).values({
        ...accountData,
        isActive: 1,
        currentBalance: accountData.openingBalance || 0,
      }).returning();

      res.status(201).json({
        success: true,
        data: result[0],
        message: 'تم إضافة الحساب بنجاح',
      });
    } catch (error: any) {
      console.error('Create account error:', error);
      if (error.message?.includes('UNIQUE')) {
        res.status(400).json({ error: 'رمز الحساب موجود بالفعل' });
      } else {
        res.status(500).json({ error: 'Failed to create account' });
      }
    }
  }
);

/**
 * تسوية كشف الحساب البنكي
 */
const reconcileStatementSchema = z.object({
  paymentMethodId: z.number(),
  statementDate: z.string(),
  closingBalance: z.number(),
  transactions: z.array(z.object({
    transactionId: z.number(),
    matched: z.boolean(),
  })),
  notes: z.string().optional(),
});

router.post('/bank-reconciliation',
  authenticate,
  authorize('treasury', 'update'),
  validate(reconcileStatementSchema),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { paymentMethodId, statementDate, closingBalance, transactions, notes } = req.body;

      // Create bank statement
      const statementCode = `BS-${dayjs().format('YYYYMMDD')}-${paymentMethodId}`;

      const result = await db.insert(bankStatements).values({
        statementCode,
        paymentMethodId,
        bankName: '', // To be filled
        accountNumber: '', // To be filled
        statementDate,
        fromDate: dayjs(statementDate).startOf('month').format('YYYY-MM-DD'),
        toDate: statementDate,
        openingBalance: 0, // To be calculated
        closingBalance,
        totalDeposits: 0, // To be calculated
        totalWithdrawals: 0, // To be calculated
        isReconciled: 1,
        reconciledDate: dayjs().format('YYYY-MM-DD'),
        reconciledBy: req.user!.id,
        reconciliationNotes: notes,
        status: 'reconciled',
        createdBy: req.user!.id,
      }).returning();

      res.status(201).json({
        success: true,
        data: result[0],
        message: 'تمت التسوية بنجاح',
      });
    } catch (error) {
      console.error('Bank reconciliation error:', error);
      res.status(500).json({ error: 'Failed to reconcile bank statement' });
    }
  }
);

/**
 * البحث في المعاملات
 */
router.get('/search-transactions',
  authenticate,
  authorize('treasury', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { query, from, to, minAmount, maxAmount, type } = req.query;

      let conditions: any[] = [];

      if (query) {
        conditions.push(
          or(
            like(generalLedger.description, `%${query}%`),
            like(generalLedger.entryCode, `%${query}%`),
            like(generalLedger.referenceCode, `%${query}%`)
          )
        );
      }

      if (from) conditions.push(gte(generalLedger.entryDate, from as string));
      if (to) conditions.push(lte(generalLedger.entryDate, to as string));
      if (type) conditions.push(eq(generalLedger.entryType, type as string));

      if (minAmount || maxAmount) {
        const amountConditions: any[] = [];
        if (minAmount) {
          amountConditions.push(
            or(
              gte(generalLedger.debit, parseFloat(minAmount as string)),
              gte(generalLedger.credit, parseFloat(minAmount as string))
            )
          );
        }
        if (maxAmount) {
          amountConditions.push(
            or(
              lte(generalLedger.debit, parseFloat(maxAmount as string)),
              lte(generalLedger.credit, parseFloat(maxAmount as string))
            )
          );
        }
        conditions.push(...amountConditions);
      }

      const results = await db
        .select({
          id: generalLedger.id,
          date: generalLedger.entryDate,
          code: generalLedger.entryCode,
          type: generalLedger.entryType,
          description: generalLedger.description,
          amount: sql`CASE WHEN ${generalLedger.debit} > 0 THEN ${generalLedger.debit} ELSE ${generalLedger.credit} END`,
          direction: sql`CASE WHEN ${generalLedger.debit} > 0 THEN 'debit' ELSE 'credit' END`,
          balance: generalLedger.balance,
          referenceType: generalLedger.referenceType,
          referenceCode: generalLedger.referenceCode,
          paymentMethod: sql`(SELECT name FROM payment_methods WHERE id = ${generalLedger.paymentMethodId})`,
        })
        .from(generalLedger)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(generalLedger.entryDate))
        .limit(100)
        .all();

      res.json({
        success: true,
        data: results,
        count: results.length,
      });
    } catch (error) {
      console.error('Search transactions error:', error);
      res.status(500).json({ error: 'Failed to search transactions' });
    }
  }
);

/**
 * تصدير كشف الحساب - PDF
 */
router.get('/export/statement/:accountId',
  authenticate,
  authorize('treasury', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { accountId } = req.params;
      const { from, to, format = 'csv' } = req.query;

      const fromDate = from as string || dayjs().subtract(30, 'days').format('YYYY-MM-DD');
      const toDate = to as string || dayjs().format('YYYY-MM-DD');

      // Get account details
      const account = await db
        .select()
        .from(paymentMethods)
        .where(eq(paymentMethods.id, parseInt(accountId)))
        .get();

      if (!account) {
        res.status(404).json({ error: 'الحساب غير موجود' });
        return;
      }

      // Get transactions
      const transactions = await db
        .select({
          date: accountTransactions.createdAt,
          code: accountTransactions.transactionCode,
          description: accountTransactions.description,
          debit: sql`CASE WHEN ${accountTransactions.type} = 'in' THEN ${accountTransactions.amount} ELSE 0 END`.as('debit'),
          credit: sql`CASE WHEN ${accountTransactions.type} = 'out' THEN ${accountTransactions.amount} ELSE 0 END`.as('credit'),
          balance: accountTransactions.balanceAfter,
        })
        .from(accountTransactions)
        .where(
          and(
            eq(accountTransactions.paymentMethodId, parseInt(accountId)),
            gte(accountTransactions.createdAt, fromDate),
            lte(accountTransactions.createdAt, toDate)
          )
        )
        .orderBy(asc(accountTransactions.createdAt))
        .all();

      if (format === 'pdf' || format === 'excel') {
        // For now, return CSV data - you can implement PDF/Excel generation later
        const csvData = [
          ['التاريخ', 'الكود', 'الوصف', 'مدين', 'دائن', 'الرصيد'],
          ...transactions.map(t => [
            dayjs(t.date).format('YYYY-MM-DD'),
            t.code,
            t.description,
            t.debit || 0,
            t.credit || 0,
            t.balance || 0
          ])
        ];

        const csv = csvData.map(row => row.join(',')).join('\n');

        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename=statement-${accountId}-${dayjs().format('YYYYMMDD')}.csv`);
        res.send('\ufeff' + csv); // UTF-8 BOM for Excel
      } else {
        res.json({
          success: true,
          data: {
            account: {
              name: account.name,
              type: account.type,
            },
            period: { from: fromDate, to: toDate },
            transactions,
          },
        });
      }
    } catch (error) {
      console.error('Export statement error:', error);
      res.status(500).json({ error: 'Failed to export statement' });
    }
  }
);

export default router;
