import { db } from '../db/index.js';
import { receipts } from '../db/schema/receipts.js';
import { sql, desc, like, eq, and } from 'drizzle-orm';
import dayjs from 'dayjs';

/**
 * توليد رقم إيصال تسلسلي فريد
 * الصيغة: REC-YYYYMMDD-0001
 * مثال: REC-20241215-0001
 */
export async function generateReceiptNumber(): Promise<string> {
  const today = dayjs().format('YYYYMMDD');
  const prefix = `REC-${today}-`;

  // البحث عن آخر رقم إيصال لهذا اليوم
  const lastReceipt = await db
    .select({ receiptNumber: receipts.receiptNumber })
    .from(receipts)
    .where(like(receipts.receiptNumber, `${prefix}%`))
    .orderBy(desc(receipts.id))
    .limit(1)
    .get();

  let sequence = 1;
  if (lastReceipt && lastReceipt.receiptNumber) {
    // استخراج الرقم التسلسلي من آخر إيصال
    const parts = lastReceipt.receiptNumber.split('-');
    if (parts.length === 3) {
      const lastSequence = parseInt(parts[2]);
      if (!isNaN(lastSequence)) {
        sequence = lastSequence + 1;
      }
    }
  }

  // تنسيق الرقم التسلسلي بأربعة أرقام
  const receiptNumber = `${prefix}${sequence.toString().padStart(4, '0')}`;
  
  return receiptNumber;
}

/**
 * إنشاء إيصال جديد في جدول الإيصالات الموحد
 */
export async function createReceipt(data: {
  sourceType: string;
  sourceId: number;
  companyId?: number;
  customerName: string;
  customerPhone?: string;
  amount: number;
  currency?: string;
  bookingDetails?: any;
  notes?: string;
  createdBy?: number;
}): Promise<string> {
  const receiptNumber = await generateReceiptNumber();

  await db.insert(receipts).values({
    receiptNumber,
    sourceType: data.sourceType,
    sourceId: data.sourceId,
    companyId: data.companyId || null,
    customerName: data.customerName,
    customerPhone: data.customerPhone || null,
    amount: data.amount,
    currency: data.currency || 'EGP',
    bookingDetails: data.bookingDetails ? JSON.stringify(data.bookingDetails) : null,
    notes: data.notes || null,
    createdBy: data.createdBy || null,
    status: 'active',
  });

  return receiptNumber;
}

/**
 * الحصول على رقم الإيصال من جدول الإيصالات
 */
export async function getReceiptNumber(sourceType: string, sourceId: number): Promise<string | null> {
  const receipt = await db
    .select({ receiptNumber: receipts.receiptNumber })
    .from(receipts)
    .where(
      and(
        eq(receipts.sourceType, sourceType),
        eq(receipts.sourceId, sourceId)
      )
    )
    .limit(1)
    .get();

  return receipt?.receiptNumber || null;
}

