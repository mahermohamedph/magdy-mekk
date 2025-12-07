import { and, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { accountantTransfers } from '../db/schema/accountant-transfers.js';

export type AccountantTransferSourceType =
  | 'booking'
  | 'company_booking'
  | 'flight_individual'
  | 'flight_corporate'
  | 'pilgrimage_hajj'
  | 'pilgrimage_umrah'
  | 'visa'
  | 'bus_private'
  | 'bus_corporate'
  | 'b2b_transport'
  | 'b2b_hajj_umrah_visa'
  | 'b2b_flight'
  | 'b2b_room';

interface CreateTransferInput {
  sourceType: AccountantTransferSourceType;
  sourceId: number;
  sourceCode?: string | null;
  customerName?: string | null;
  employeeId?: number | null;
  amount: number;
  currency?: string | null;
  suggestedPaymentMethodId?: number | null;
  notes?: string | null;
  meta?: Record<string, any> | null;
  createdBy?: number | null;
}

export async function createAccountantTransfer(input: CreateTransferInput) {
  if (input.amount <= 0) {
    throw new Error('لا يمكن إنشاء تحويل بمبلغ صفر أو سالب');
  }

  const existing = await db
    .select()
    .from(accountantTransfers)
    .where(
      and(
        eq(accountantTransfers.sourceType, input.sourceType),
        eq(accountantTransfers.sourceId, input.sourceId),
        eq(accountantTransfers.status, 'pending')
      )
    )
    .get();

  if (existing) {
    throw new Error('يوجد تحويل قيد المراجعة لهذا الحجز بالفعل');
  }

  const [transfer] = await db
    .insert(accountantTransfers)
    .values({
      sourceType: input.sourceType,
      sourceId: input.sourceId,
      sourceCode: input.sourceCode || null,
      customerName: input.customerName || null,
      employeeId: input.employeeId || null,
      amount: input.amount,
      currency: input.currency || 'EGP',
      suggestedPaymentMethodId: input.suggestedPaymentMethodId || null,
      status: 'pending',
      notes: input.notes || null,
      meta: input.meta ? JSON.stringify(input.meta) : null,
      createdBy: input.createdBy || null,
    })
    .returning();

  return transfer;
}

interface ConfirmTransferInput {
  transferId: number;
  paymentMethodId: number;
  amount?: number;
  accountantNotes?: string | null;
  confirmedBy?: number | null;
}

export async function confirmAccountantTransfer(input: ConfirmTransferInput) {
  const transfer = await db
    .select()
    .from(accountantTransfers)
    .where(eq(accountantTransfers.id, input.transferId))
    .get();

  if (!transfer) {
    throw new Error('طلب التحويل غير موجود');
  }

  if (transfer.status !== 'pending') {
    throw new Error('لا يمكن تأكيد تحويل غير قيد الانتظار');
  }

  const finalAmount = input.amount ?? transfer.amount;

  if (!finalAmount || finalAmount <= 0) {
    throw new Error('المبلغ المطلوب غير صالح');
  }

  // إنشاء معاملة الخزنة الفعلية
  // ✅ استخدام createTransaction مباشرة بدلاً من processBookingPayment
  // لأن التحويلات قد تكون من أنواع مختلفة (balance_transfer, manual, إلخ)
  const { createTransaction } = await import('./booking-financial.js');
  
  // تحديد نوع المرجع والوصف بناءً على sourceType
  let referenceType: 'booking' | 'booking_update' | 'cancellation' | 'transfer' | 'manual' = 'manual';
  let description = `تحويل محاسب - ${transfer.sourceCode || `#${transfer.id}`}`;
  
  if (transfer.sourceType === 'booking' || transfer.sourceType === 'company_booking') {
    referenceType = 'booking';
    description = `دفعة حجز ${transfer.sourceCode || `#${transfer.sourceId}`} - ${transfer.customerName || 'عميل'}`;
  } else if (transfer.sourceType.includes('b2b') || transfer.sourceType.includes('flight') || transfer.sourceType.includes('bus')) {
    referenceType = 'booking';
    description = `${transfer.sourceType} - ${transfer.sourceCode || `#${transfer.sourceId}`} - ${transfer.customerName || 'عميل'}`;
  } else if (transfer.meta && JSON.parse(transfer.meta || '{}').transferType === 'balance_transfer') {
    referenceType = 'transfer';
    const meta = JSON.parse(transfer.meta || '{}');
    description = `تحويل رصيد: ${meta.reason || 'تحويل بين الحسابات'}`;
  } else {
    referenceType = 'manual';
    description = transfer.customerName || `تحويل محاسب - ${transfer.sourceCode || `#${transfer.id}`}`;
  }
  
  await createTransaction({
    paymentMethodId: input.paymentMethodId,
    type: 'in', // التحويلات دائماً إضافة للخزنة
    amount: finalAmount,
    referenceType,
    referenceId: transfer.sourceId > 0 ? transfer.sourceId : undefined,
    description,
    notes: transfer.notes || input.accountantNotes || undefined,
    createdBy: input.confirmedBy || undefined,
  });

  await db
    .update(accountantTransfers)
    .set({
      status: 'confirmed',
      destinationPaymentMethodId: input.paymentMethodId,
      confirmedAmount: finalAmount,
      confirmedBy: input.confirmedBy || null,
      confirmedAt: new Date().toISOString(),
      accountantNotes: input.accountantNotes || null,
      updatedAt: new Date().toISOString(),
      updatedBy: input.confirmedBy || null,
    })
    .where(eq(accountantTransfers.id, transfer.id));

  return { ...transfer, status: 'confirmed', confirmedAmount: finalAmount };
}

interface ReturnTransferInput {
  transferId: number;
  reason: string;
  returnedBy?: number | null;
}

export async function returnAccountantTransfer(input: ReturnTransferInput) {
  if (!input.reason || input.reason.trim().length < 3) {
    throw new Error('يجب كتابة سبب واضح لإرجاع التحويل');
  }

  const transfer = await db
    .select()
    .from(accountantTransfers)
    .where(eq(accountantTransfers.id, input.transferId))
    .get();

  if (!transfer) {
    throw new Error('طلب التحويل غير موجود');
  }

  if (transfer.status !== 'pending') {
    throw new Error('لا يمكن إرجاع تحويل غير قيد الانتظار');
  }

  await db
    .update(accountantTransfers)
    .set({
      status: 'returned',
      returnReason: input.reason,
      returnedBy: input.returnedBy || null,
      returnedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      updatedBy: input.returnedBy || null,
    })
    .where(eq(accountantTransfers.id, transfer.id));

  return { ...transfer, status: 'returned', returnReason: input.reason };
}




