/**
 * Accounting Service - نظام محاسبي ذكي ومتكامل
 * يتتبع كل حركة مالية في النظام بشكل تلقائي
 */

import { db } from '../db/index.js';
import {
  generalLedger,
  journalEntries,
  journalEntryLines,
  chartOfAccounts,
  bankStatements,
  bankStatementLines,
  cashFlow,
  financialReports,
  financialAuditLog
} from '../db/schema/accounting.js';
import { accountTransactions, paymentMethods } from '../db/schema/payment-methods.js';
import { bookings } from '../db/schema/bookings.js';
import { payments } from '../db/schema/payments.js';
import { commissions } from '../db/schema/commissions.js';
import { eq, and, gte, lte, desc, asc, sql, inArray } from 'drizzle-orm';
import dayjs from 'dayjs';

interface TransactionEntry {
  type: 'booking' | 'payment' | 'expense' | 'commission' | 'refund' | 'transfer';
  referenceId: number;
  referenceCode: string;
  amount: number;
  paymentMethodId: number;
  customerId?: number;
  partnerId?: number;
  employeeId?: number;
  description: string;
  date?: string;
}

export class AccountingService {
  private static instance: AccountingService;

  private constructor() {}

  static getInstance(): AccountingService {
    if (!AccountingService.instance) {
      AccountingService.instance = new AccountingService();
    }
    return AccountingService.instance;
  }

  /**
   * تسجيل معاملة في دفتر الأستاذ العام
   */
  async recordTransaction(entry: TransactionEntry, userId: number): Promise<void> {
    try {
      const transactionDate = entry.date || dayjs().format('YYYY-MM-DD');
      const entryCode = await this.generateEntryCode('GL', transactionDate);

      // Get payment method details
      const paymentMethod = await db
        .select()
        .from(paymentMethods)
        .where(eq(paymentMethods.id, entry.paymentMethodId))
        .get();

      if (!paymentMethod) {
        throw new Error('Payment method not found');
      }

      // Determine account type and category based on transaction type
      let accountType: string;
      let accountCategory: string;
      let debit = 0;
      let credit = 0;

      switch (entry.type) {
        case 'booking':
        case 'payment':
          accountType = 'asset';
          accountCategory = paymentMethod.type === 'cash' ? 'cash' : 'bank';
          debit = entry.amount;
          break;
        case 'expense':
        case 'commission':
          accountType = 'expense';
          accountCategory = entry.type;
          credit = entry.amount;
          break;
        case 'refund':
          accountType = 'asset';
          accountCategory = paymentMethod.type === 'cash' ? 'cash' : 'bank';
          credit = entry.amount;
          break;
        case 'transfer':
          accountType = 'asset';
          accountCategory = 'transfer';
          debit = entry.amount;
          credit = entry.amount;
          break;
        default:
          accountType = 'revenue';
          accountCategory = 'other';
      }

      // Calculate new balance
      const currentBalance = paymentMethod.currentBalance || 0;
      const newBalance = entry.type === 'refund' || entry.type === 'expense' || entry.type === 'commission'
        ? currentBalance - entry.amount
        : currentBalance + entry.amount;

      // Record in general ledger
      await db.insert(generalLedger).values({
        entryCode,
        entryDate: transactionDate,
        entryType: entry.type === 'payment' ? 'receipt' : entry.type,
        accountType,
        accountCategory,
        accountName: paymentMethod.name,
        accountCode: `PM-${paymentMethod.id}`,
        debit,
        credit,
        balance: newBalance,
        referenceType: entry.type,
        referenceId: entry.referenceId,
        referenceCode: entry.referenceCode,
        description: entry.description,
        paymentMethodId: entry.paymentMethodId,
        customerId: entry.customerId,
        partnerId: entry.partnerId,
        employeeId: entry.employeeId,
        status: 'posted',
        createdBy: userId,
      });

      // Update payment method balance
      await db
        .update(paymentMethods)
        .set({ currentBalance: newBalance })
        .where(eq(paymentMethods.id, entry.paymentMethodId));

      // Record in cash flow
      await this.recordCashFlow({
        flowDate: transactionDate,
        flowType: 'operating',
        flowCategory: entry.type,
        direction: entry.type === 'refund' || entry.type === 'expense' || entry.type === 'commission' ? 'outflow' : 'inflow',
        amount: entry.amount,
        paymentMethodId: entry.paymentMethodId,
        accountCode: `PM-${paymentMethod.id}`,
        referenceType: entry.type,
        referenceId: entry.referenceId,
        referenceCode: entry.referenceCode,
        description: entry.description,
        createdBy: userId,
      });

      // Log audit trail
      await this.logAudit({
        action: 'create',
        entityType: 'general_ledger',
        entityId: entry.referenceId,
        newValues: JSON.stringify(entry),
        userId,
        userName: `User-${userId}`,
        userRole: 'system',
      });
    } catch (error) {
      console.error('Error recording transaction:', error);
      throw error;
    }
  }

  /**
   * إنشاء قيد يومية
   */
  async createJournalEntry(
    entries: Array<{
      accountCode: string;
      accountName: string;
      debit?: number;
      credit?: number;
      description?: string;
    }>,
    description: string,
    userId: number
  ): Promise<number> {
    try {
      const entryDate = dayjs().format('YYYY-MM-DD');
      const journalCode = await this.generateEntryCode('JE', entryDate);

      // Calculate totals
      const totalDebit = entries.reduce((sum, e) => sum + (e.debit || 0), 0);
      const totalCredit = entries.reduce((sum, e) => sum + (e.credit || 0), 0);

      if (Math.abs(totalDebit - totalCredit) > 0.01) {
        throw new Error('Journal entry is not balanced');
      }

      // Create journal entry
      const result = await db.insert(journalEntries).values({
        journalCode,
        entryDate,
        journalType: 'general',
        totalDebit,
        totalCredit,
        description,
        fiscalYear: dayjs().year(),
        fiscalMonth: dayjs().month() + 1,
        status: 'posted',
        createdBy: userId,
      }).returning();

      const journalEntryId = result[0].id;

      // Create journal entry lines
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        await db.insert(journalEntryLines).values({
          journalEntryId,
          accountCode: entry.accountCode,
          accountName: entry.accountName,
          debit: entry.debit || 0,
          credit: entry.credit || 0,
          description: entry.description,
          lineNumber: i + 1,
        });
      }

      return journalEntryId;
    } catch (error) {
      console.error('Error creating journal entry:', error);
      throw error;
    }
  }

  /**
   * الحصول على كشف حساب تفصيلي
   */
  async getDetailedStatement(
    paymentMethodId: number,
    fromDate: string,
    toDate: string
  ): Promise<any> {
    try {
      // Get payment method details
      const paymentMethod = await db
        .select()
        .from(paymentMethods)
        .where(eq(paymentMethods.id, paymentMethodId))
        .get();

      if (!paymentMethod) {
        throw new Error('Payment method not found');
      }

      // Get all transactions
      const transactions = await db
        .select({
          id: generalLedger.id,
          date: generalLedger.entryDate,
          code: generalLedger.entryCode,
          type: generalLedger.entryType,
          description: generalLedger.description,
          debit: generalLedger.debit,
          credit: generalLedger.credit,
          balance: generalLedger.balance,
          referenceType: generalLedger.referenceType,
          referenceCode: generalLedger.referenceCode,
          customerName: sql`(SELECT name FROM customers WHERE id = ${generalLedger.customerId})`,
          partnerName: sql`(SELECT name FROM partners WHERE id = ${generalLedger.partnerId})`,
          employeeName: sql`(SELECT name FROM users WHERE id = ${generalLedger.employeeId})`,
        })
        .from(generalLedger)
        .where(
          and(
            eq(generalLedger.paymentMethodId, paymentMethodId),
            gte(generalLedger.entryDate, fromDate),
            lte(generalLedger.entryDate, toDate)
          )
        )
        .orderBy(asc(generalLedger.entryDate), asc(generalLedger.id))
        .all();

      // Calculate opening balance
      const openingBalanceResult = await db
        .select({
          balance: sql`COALESCE(
            (SELECT balance FROM general_ledger 
             WHERE payment_method_id = ${paymentMethodId} 
             AND entry_date < ${fromDate} 
             ORDER BY entry_date DESC, id DESC 
             LIMIT 1), 0)`
        })
        .from(generalLedger)
        .get();

      const openingBalance = openingBalanceResult?.balance || 0;

      // Calculate totals
      const totals = transactions.reduce(
        (acc, t) => ({
          totalDebit: acc.totalDebit + (t.debit || 0),
          totalCredit: acc.totalCredit + (t.credit || 0),
          transactionCount: acc.transactionCount + 1,
        }),
        { totalDebit: 0, totalCredit: 0, transactionCount: 0 }
      );

      const closingBalance = transactions.length > 0 
        ? transactions[transactions.length - 1].balance 
        : openingBalance;

      return {
        paymentMethod: {
          id: paymentMethod.id,
          name: paymentMethod.name,
          type: paymentMethod.type,
          accountNumber: paymentMethod.accountNumber,
          bankName: paymentMethod.bankName,
        },
        period: {
          from: fromDate,
          to: toDate,
        },
        balances: {
          opening: openingBalance,
          closing: closingBalance,
          current: paymentMethod.currentBalance,
        },
        totals: {
          ...totals,
          netMovement: totals.totalDebit - totals.totalCredit,
        },
        transactions,
      };
    } catch (error) {
      console.error('Error getting detailed statement:', error);
      throw error;
    }
  }

  /**
   * الحصول على تقرير مالي شامل
   */
  async generateFinancialReport(
    reportType: 'income_statement' | 'balance_sheet' | 'cash_flow' | 'trial_balance',
    fromDate: string,
    toDate: string,
    userId: number
  ): Promise<any> {
    try {
      const reportCode = await this.generateEntryCode('FR', dayjs().format('YYYY-MM-DD'));
      let reportData: any = {};

      switch (reportType) {
        case 'income_statement':
          reportData = await this.generateIncomeStatement(fromDate, toDate);
          break;
        case 'balance_sheet':
          reportData = await this.generateBalanceSheet(toDate);
          break;
        case 'cash_flow':
          reportData = await this.generateCashFlowStatement(fromDate, toDate);
          break;
        case 'trial_balance':
          reportData = await this.generateTrialBalance(toDate);
          break;
      }

      // Save report
      const result = await db.insert(financialReports).values({
        reportCode,
        reportName: this.getReportName(reportType),
        reportType,
        periodType: this.getPeriodType(fromDate, toDate),
        fromDate,
        toDate,
        reportData: JSON.stringify(reportData),
        status: 'generated',
        generatedBy: userId,
      }).returning();

      return {
        reportId: result[0].id,
        reportCode,
        reportType,
        data: reportData,
      };
    } catch (error) {
      console.error('Error generating financial report:', error);
      throw error;
    }
  }

  /**
   * توليد قائمة الدخل
   */
  private async generateIncomeStatement(fromDate: string, toDate: string): Promise<any> {
    // Get revenues
    const revenues = await db
      .select({
        category: generalLedger.accountCategory,
        amount: sql`SUM(${generalLedger.credit} - ${generalLedger.debit})`,
      })
      .from(generalLedger)
      .where(
        and(
          eq(generalLedger.accountType, 'revenue'),
          gte(generalLedger.entryDate, fromDate),
          lte(generalLedger.entryDate, toDate)
        )
      )
      .groupBy(generalLedger.accountCategory)
      .all();

    // Get expenses
    const expenses = await db
      .select({
        category: generalLedger.accountCategory,
        amount: sql`SUM(${generalLedger.debit} - ${generalLedger.credit})`,
      })
      .from(generalLedger)
      .where(
        and(
          eq(generalLedger.accountType, 'expense'),
          gte(generalLedger.entryDate, fromDate),
          lte(generalLedger.entryDate, toDate)
        )
      )
      .groupBy(generalLedger.accountCategory)
      .all();

    const totalRevenue = revenues.reduce((sum, r) => sum + Number(r.amount), 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
    const netIncome = totalRevenue - totalExpenses;

    return {
      revenues: {
        items: revenues,
        total: totalRevenue,
      },
      expenses: {
        items: expenses,
        total: totalExpenses,
      },
      netIncome,
      profitMargin: totalRevenue > 0 ? (netIncome / totalRevenue) * 100 : 0,
    };
  }

  /**
   * توليد الميزانية العمومية
   */
  private async generateBalanceSheet(asOfDate: string): Promise<any> {
    // Get assets
    const assets = await db
      .select({
        category: generalLedger.accountCategory,
        amount: sql`SUM(${generalLedger.debit} - ${generalLedger.credit})`,
      })
      .from(generalLedger)
      .where(
        and(
          eq(generalLedger.accountType, 'asset'),
          lte(generalLedger.entryDate, asOfDate)
        )
      )
      .groupBy(generalLedger.accountCategory)
      .all();

    // Get liabilities
    const liabilities = await db
      .select({
        category: generalLedger.accountCategory,
        amount: sql`SUM(${generalLedger.credit} - ${generalLedger.debit})`,
      })
      .from(generalLedger)
      .where(
        and(
          eq(generalLedger.accountType, 'liability'),
          lte(generalLedger.entryDate, asOfDate)
        )
      )
      .groupBy(generalLedger.accountCategory)
      .all();

    // Get equity
    const equity = await db
      .select({
        category: generalLedger.accountCategory,
        amount: sql`SUM(${generalLedger.credit} - ${generalLedger.debit})`,
      })
      .from(generalLedger)
      .where(
        and(
          eq(generalLedger.accountType, 'equity'),
          lte(generalLedger.entryDate, asOfDate)
        )
      )
      .groupBy(generalLedger.accountCategory)
      .all();

    const totalAssets = assets.reduce((sum, a) => sum + Number(a.amount), 0);
    const totalLiabilities = liabilities.reduce((sum, l) => sum + Number(l.amount), 0);
    const totalEquity = equity.reduce((sum, e) => sum + Number(e.amount), 0);

    return {
      assets: {
        items: assets,
        total: totalAssets,
      },
      liabilities: {
        items: liabilities,
        total: totalLiabilities,
      },
      equity: {
        items: equity,
        total: totalEquity,
      },
      balanceCheck: totalAssets - (totalLiabilities + totalEquity),
    };
  }

  /**
   * توليد كشف التدفق النقدي
   */
  private async generateCashFlowStatement(fromDate: string, toDate: string): Promise<any> {
    const flows = await db
      .select({
        flowType: cashFlow.flowType,
        flowCategory: cashFlow.flowCategory,
        direction: cashFlow.direction,
        amount: sql`SUM(${cashFlow.amount})`,
      })
      .from(cashFlow)
      .where(
        and(
          gte(cashFlow.flowDate, fromDate),
          lte(cashFlow.flowDate, toDate)
        )
      )
      .groupBy(cashFlow.flowType, cashFlow.flowCategory, cashFlow.direction)
      .all();

    const operating = flows.filter(f => f.flowType === 'operating');
    const investing = flows.filter(f => f.flowType === 'investing');
    const financing = flows.filter(f => f.flowType === 'financing');

    const calculateNet = (flows: any[]) => {
      const inflows = flows.filter(f => f.direction === 'inflow').reduce((sum, f) => sum + Number(f.amount), 0);
      const outflows = flows.filter(f => f.direction === 'outflow').reduce((sum, f) => sum + Number(f.amount), 0);
      return inflows - outflows;
    };

    return {
      operating: {
        items: operating,
        net: calculateNet(operating),
      },
      investing: {
        items: investing,
        net: calculateNet(investing),
      },
      financing: {
        items: financing,
        net: calculateNet(financing),
      },
      netCashFlow: calculateNet(flows),
    };
  }

  /**
   * توليد ميزان المراجعة
   */
  private async generateTrialBalance(asOfDate: string): Promise<any> {
    const accounts = await db
      .select({
        accountCode: generalLedger.accountCode,
        accountName: generalLedger.accountName,
        accountType: generalLedger.accountType,
        debit: sql`SUM(${generalLedger.debit})`,
        credit: sql`SUM(${generalLedger.credit})`,
      })
      .from(generalLedger)
      .where(lte(generalLedger.entryDate, asOfDate))
      .groupBy(generalLedger.accountCode, generalLedger.accountName, generalLedger.accountType)
      .all();

    const totalDebit = accounts.reduce((sum, a) => sum + Number(a.debit), 0);
    const totalCredit = accounts.reduce((sum, a) => sum + Number(a.credit), 0);

    return {
      accounts,
      totals: {
        debit: totalDebit,
        credit: totalCredit,
        difference: Math.abs(totalDebit - totalCredit),
        isBalanced: Math.abs(totalDebit - totalCredit) < 0.01,
      },
    };
  }

  /**
   * تسجيل التدفق النقدي
   */
  private async recordCashFlow(data: any): Promise<void> {
    const fiscalDate = dayjs(data.flowDate);
    await db.insert(cashFlow).values({
      ...data,
      fiscalYear: fiscalDate.year(),
      fiscalMonth: fiscalDate.month() + 1,
      fiscalWeek: Math.ceil(fiscalDate.date() / 7),
      status: 'actual',
    });
  }

  /**
   * تسجيل سجل التدقيق
   */
  private async logAudit(data: any): Promise<void> {
    await db.insert(financialAuditLog).values(data);
  }

  /**
   * توليد رمز المعاملة
   */
  private async generateEntryCode(prefix: string, date: string): Promise<string> {
    const year = dayjs(date).format('YYYY');
    const month = dayjs(date).format('MM');
    
    const lastEntry = await db
      .select({ entryCode: generalLedger.entryCode })
      .from(generalLedger)
      .where(sql`${generalLedger.entryCode} LIKE ${`${prefix}-${year}${month}-%`}`)
      .orderBy(desc(generalLedger.entryCode))
      .limit(1)
      .get();

    let sequence = 1;
    if (lastEntry) {
      const lastSequence = parseInt(lastEntry.entryCode.split('-').pop() || '0');
      sequence = lastSequence + 1;
    }

    return `${prefix}-${year}${month}-${sequence.toString().padStart(4, '0')}`;
  }

  /**
   * الحصول على اسم التقرير
   */
  private getReportName(type: string): string {
    const names: any = {
      income_statement: 'قائمة الدخل',
      balance_sheet: 'الميزانية العمومية',
      cash_flow: 'كشف التدفق النقدي',
      trial_balance: 'ميزان المراجعة',
    };
    return names[type] || type;
  }

  /**
   * تحديد نوع الفترة
   */
  private getPeriodType(fromDate: string, toDate: string): string {
    const days = dayjs(toDate).diff(dayjs(fromDate), 'day');
    if (days <= 1) return 'daily';
    if (days <= 7) return 'weekly';
    if (days <= 31) return 'monthly';
    if (days <= 93) return 'quarterly';
    return 'annual';
  }
}

// Export singleton instance
export const accountingService = AccountingService.getInstance();
