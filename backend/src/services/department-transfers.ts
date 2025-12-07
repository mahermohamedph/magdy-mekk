import { and, eq, or, desc } from 'drizzle-orm';
import { db } from '../db/index.js';
import { departmentTransfers, departmentTransferComments, users, bookings } from '../db/schema/index.js';
import { createAccountantTransfer } from './accountant-transfers.js';
import { createSmartNotification, NotificationType, NotificationPriority } from './smart-notifications.js';
import { getIO } from './socket.js';
import * as schema from '../db/schema/index.js';

/**
 * أنواع الإدارات المتاحة في النظام
 */
export type DepartmentType =
  | 'bookings' // إدارة حجوزات العملاء
  | 'hotels' // إدارة الغرف
  | 'flights' // إدارة الطيران
  | 'buses' // إدارة الحافلات
  | 'internal_trips' // إدارة الرحلات الداخلية
  | 'pilgrimage' // إدارة الحج والعمرة والتأشيرات
  | 'sales' // إدارة المبيعات
  | 'b2b' // إدارة الشركات B2B
  | 'accountant'; // المحاسب

/**
 * أنواع المصادر (source types)
 */
export type SourceType =
  | 'booking'
  | 'room_booking'
  | 'flight_booking'
  | 'bus_booking'
  | 'internal_trip'
  | 'hajj'
  | 'umrah'
  | 'visa'
  | 'b2b_room'
  | 'b2b_transport'
  | 'b2b_flight'
  | 'b2b_hajj_umrah_visa';

/**
 * حالات التحويل
 */
export type TransferStatus = 'pending' | 'reviewed' | 'approved' | 'rejected' | 'forwarded_to_accountant' | 'cancelled';

interface CreateDepartmentTransferInput {
  sourceDepartment: DepartmentType;
  sourceType: SourceType;
  sourceId: number;
  sourceCode?: string | null;
  customerName?: string | null;
  customerId?: number | null;
  targetDepartment: DepartmentType | DepartmentType[]; // دعم تحويل متعدد
  targetType?: string | null;
  amount: number;
  currency?: string | null;
  notes?: string | null;
  transferReason?: string | null;
  priority?: 'urgent' | 'normal' | 'low';
  deadline?: string | null; // ISO date string
  meta?: Record<string, any> | null;
  createdBy?: number | null;
}

/**
 * إنشاء تحويل بين إدارتين (يدعم تحويل متعدد)
 */
export async function createDepartmentTransfer(input: CreateDepartmentTransferInput) {
  if (input.amount <= 0) {
    throw new Error('لا يمكن إنشاء تحويل بمبلغ صفر أو سالب');
  }

  const targetDepartments = Array.isArray(input.targetDepartment) 
    ? input.targetDepartment 
    : [input.targetDepartment];

  // التحقق من عدم وجود تحويل معلق لنفس المصدر
  const existing = await db
    .select()
    .from(departmentTransfers)
    .where(
      and(
        eq(departmentTransfers.sourceType, input.sourceType),
        eq(departmentTransfers.sourceId, input.sourceId),
        eq(departmentTransfers.status, 'pending')
      )
    )
    .get();

  if (existing) {
    throw new Error('يوجد تحويل قيد المراجعة لهذا الطلب بالفعل');
  }

  const createdTransfers = [];

  // إنشاء تحويل لكل إدارة مستلمة
  for (const targetDept of targetDepartments) {
    if (input.sourceDepartment === targetDept) {
      continue; // تخطي إذا كانت نفس الإدارة
    }

    const [transfer] = await db
      .insert(departmentTransfers)
      .values({
        sourceDepartment: input.sourceDepartment,
        sourceType: input.sourceType,
        sourceId: input.sourceId,
        sourceCode: input.sourceCode || null,
        customerName: input.customerName || null,
        customerId: input.customerId || null,
        targetDepartment: targetDept,
        targetType: input.targetType || null,
        amount: input.amount,
        currency: input.currency || 'EGP',
        notes: input.notes || null,
        transferReason: input.transferReason || null,
        priority: input.priority || 'normal',
        deadline: input.deadline || null,
        status: 'pending',
        meta: input.meta ? JSON.stringify(input.meta) : null,
        createdBy: input.createdBy || null,
      })
      .returning();

    createdTransfers.push(transfer);

    // إرسال إشعار للمستخدمين في الإدارة المستلمة
    try {
      const targetUsers = await db
        .select()
        .from(users)
        .where(
          and(
            eq(users.isActive, true),
            // يمكن إضافة فلتر حسب الإدارة لاحقاً
          )
        )
        .all();

      for (const user of targetUsers) {
        await createSmartNotification({
          userId: user.id,
          type: NotificationType.ALERT,
          title: `تحويل جديد من ${getDepartmentLabel(input.sourceDepartment)}`,
          body: `تم استلام تحويل جديد بمبلغ ${input.amount} ${input.currency || 'EGP'} - ${input.customerName || 'عميل'}`,
          priority: input.priority === 'urgent' ? NotificationPriority.HIGH : NotificationPriority.MEDIUM,
          actionUrl: `/department-transfers/${transfer.id}`,
          metadata: { transferId: transfer.id, sourceDepartment: input.sourceDepartment },
        });
      }

      // إرسال إشعار عبر Socket.IO
      const io = getIO();
      io.emit('department-transfer:created', {
        transfer,
        sourceDepartment: input.sourceDepartment,
        targetDepartment: targetDept,
      });
    } catch (error) {
      console.error('Error sending notifications:', error);
    }
  }

  return Array.isArray(input.targetDepartment) ? createdTransfers : createdTransfers[0];
}

function getDepartmentLabel(dept: DepartmentType): string {
  const labels: Record<DepartmentType, string> = {
    bookings: 'إدارة حجوزات العملاء',
    hotels: 'إدارة الغرف',
    flights: 'إدارة الطيران',
    buses: 'إدارة الحافلات',
    internal_trips: 'إدارة الرحلات الداخلية',
    pilgrimage: 'إدارة الحج والعمرة والتأشيرات',
    sales: 'إدارة المبيعات',
    b2b: 'إدارة الشركات B2B',
    accountant: 'المحاسب',
  };
  return labels[dept] || dept;
}

interface ReviewTransferInput {
  transferId: number;
  status: 'approved' | 'rejected';
  reviewNotes?: string | null;
  reviewedBy?: number | null;
}

/**
 * مراجعة تحويل (موافقة أو رفض)
 */
export async function reviewDepartmentTransfer(input: ReviewTransferInput) {
  const transfer = await db
    .select()
    .from(departmentTransfers)
    .where(eq(departmentTransfers.id, input.transferId))
    .get();

  if (!transfer) {
    throw new Error('طلب التحويل غير موجود');
  }

  if (transfer.status !== 'pending') {
    throw new Error('لا يمكن مراجعة تحويل غير قيد الانتظار');
  }

  const newStatus = input.status === 'approved' ? 'approved' : 'rejected';

  await db
    .update(departmentTransfers)
    .set({
      status: newStatus,
      reviewedAt: new Date().toISOString(),
      reviewedBy: input.reviewedBy || null,
      reviewNotes: input.reviewNotes || null,
      updatedAt: new Date().toISOString(),
      updatedBy: input.reviewedBy || null,
    })
    .where(eq(departmentTransfers.id, input.transferId));

  // إرسال إشعار للمستخدم الذي أنشأ التحويل
  if (transfer.createdBy) {
    try {
      await createSmartNotification({
        userId: transfer.createdBy,
        type: NotificationType.ALERT,
        title: `تم ${input.status === 'approved' ? 'الموافقة على' : 'رفض'} التحويل`,
        body: `تم ${input.status === 'approved' ? 'الموافقة على' : 'رفض'} التحويل من ${getDepartmentLabel(transfer.targetDepartment as DepartmentType)}`,
        priority: NotificationPriority.MEDIUM,
        actionUrl: `/department-transfers/${transfer.id}`,
        metadata: { transferId: transfer.id, status: newStatus },
      });

      // إرسال عبر Socket.IO
      const io = getIO();
      io.to(`user_${transfer.createdBy}`).emit('department-transfer:status-changed', {
        transferId: transfer.id,
        status: newStatus,
      });
    } catch (error) {
      console.error('Error sending notification:', error);
    }
  }

  // إذا تمت الموافقة، تحديث الحجز الأصلي (إذا كان موجوداً)
  if (input.status === 'approved' && transfer.sourceId) {
    try {
      await updateSourceBooking(transfer.sourceType as SourceType, transfer.sourceId, {
        departmentTransferApproved: true,
        departmentTransferId: transfer.id,
      });
    } catch (error) {
      console.error('Error updating source booking:', error);
    }
  }

  return { ...transfer, status: newStatus };
}

/**
 * تحديث الحجز الأصلي عند الموافقة على التحويل
 */
async function updateSourceBooking(sourceType: SourceType, sourceId: number, updates: any) {
  try {
    switch (sourceType) {
      case 'booking':
        // تحديث الحجز العادي
        await db.update(schema.bookings)
          .set({ 
            ...updates,
            updatedAt: new Date().toISOString(),
          })
          .where(eq(schema.bookings.id, sourceId));
        console.log(`✅ Updated booking #${sourceId} with department transfer approval`);
        break;
      
      case 'internal_trip':
        // يمكن إضافة تحديث للرحلات الداخلية لاحقاً
        console.log(`📝 Internal trip #${sourceId} approved via department transfer`, updates);
        break;
      
      case 'flight_booking':
        // يمكن إضافة تحديث لحجوزات الطيران لاحقاً
        console.log(`✈️ Flight booking #${sourceId} approved via department transfer`, updates);
        break;
      
      case 'bus_booking':
        // يمكن إضافة تحديث لحجوزات الحافلات لاحقاً
        console.log(`🚌 Bus booking #${sourceId} approved via department transfer`, updates);
        break;
      
      default:
        console.log(`📋 Source ${sourceType} #${sourceId} approved via department transfer`, updates);
    }
  } catch (error) {
    console.error(`❌ Error updating source booking ${sourceType} #${sourceId}:`, error);
    // لا نرمي الخطأ حتى لا نوقف عملية الموافقة على التحويل
  }
}

interface ForwardToAccountantInput {
  transferId: number;
  suggestedPaymentMethodId?: number | null;
  notes?: string | null;
  forwardedBy?: number | null;
}

/**
 * تحويل للمحاسب بعد الموافقة
 */
export async function forwardToAccountant(input: ForwardToAccountantInput) {
  const transfer = await db
    .select()
    .from(departmentTransfers)
    .where(eq(departmentTransfers.id, input.transferId))
    .get();

  if (!transfer) {
    throw new Error('طلب التحويل غير موجود');
  }

  if (transfer.status !== 'approved') {
    throw new Error('يجب الموافقة على التحويل أولاً قبل إرساله للمحاسب');
  }

  if (transfer.forwardedToAccountant) {
    throw new Error('تم إرسال هذا التحويل للمحاسب بالفعل');
  }

  // إنشاء تحويل للمحاسب
  const accountantTransfer = await createAccountantTransfer({
    sourceType: mapSourceTypeToAccountantType(transfer.sourceType),
    sourceId: transfer.sourceId,
    sourceCode: transfer.sourceCode || undefined,
    customerName: transfer.customerName || undefined,
    employeeId: transfer.createdBy || undefined,
    amount: transfer.amount,
    currency: transfer.currency || 'EGP',
    suggestedPaymentMethodId: input.suggestedPaymentMethodId || undefined,
    notes: input.notes || transfer.notes || undefined,
    meta: transfer.meta ? JSON.parse(transfer.meta) : undefined,
    createdBy: input.forwardedBy || undefined,
  });

  // تحديث التحويل الأصلي
  await db
    .update(departmentTransfers)
    .set({
      status: 'forwarded_to_accountant',
      forwardedToAccountant: true,
      accountantTransferId: accountantTransfer.id,
      updatedAt: new Date().toISOString(),
      updatedBy: input.forwardedBy || null,
    })
    .where(eq(departmentTransfers.id, input.transferId));

  return { ...transfer, status: 'forwarded_to_accountant', accountantTransferId: accountantTransfer.id };
}

/**
 * تحويل نوع المصدر إلى نوع المحاسب
 */
function mapSourceTypeToAccountantType(sourceType: string): any {
  const mapping: Record<string, any> = {
    booking: 'booking',
    room_booking: 'booking',
    flight_booking: 'flight_individual',
    bus_booking: 'bus_private',
    internal_trip: 'bus_private',
    hajj: 'pilgrimage_hajj',
    umrah: 'pilgrimage_umrah',
    visa: 'visa',
    b2b_room: 'b2b_room',
    b2b_transport: 'b2b_transport',
    b2b_flight: 'b2b_flight',
    b2b_hajj_umrah_visa: 'b2b_hajj_umrah_visa',
  };

  return mapping[sourceType] || 'booking';
}

interface ReturnTransferInput {
  transferId: number;
  returnReason: string;
  returnedBy?: number | null;
}

/**
 * إلغاء تحويل (قبل المراجعة)
 */
export async function cancelDepartmentTransfer(transferId: number, reason: string, cancelledBy?: number | null) {
  const transfer = await db
    .select()
    .from(departmentTransfers)
    .where(eq(departmentTransfers.id, transferId))
    .get();

  if (!transfer) {
    throw new Error('طلب التحويل غير موجود');
  }

  if (transfer.status !== 'pending') {
    throw new Error('لا يمكن إلغاء تحويل تمت مراجعته بالفعل');
  }

  await db
    .update(departmentTransfers)
    .set({
      status: 'cancelled',
      cancelledAt: new Date().toISOString(),
      cancelledBy: cancelledBy || null,
      cancellationReason: reason,
      updatedAt: new Date().toISOString(),
      updatedBy: cancelledBy || null,
    })
    .where(eq(departmentTransfers.id, transferId));

  // إرسال إشعار للمستخدمين في الإدارة المستلمة
  try {
    const targetUsers = await db
      .select()
      .from(users)
      .where(eq(users.isActive, true))
      .all();

    for (const user of targetUsers) {
      await createSmartNotification({
        userId: user.id,
        type: NotificationType.INFO,
        title: 'تم إلغاء تحويل',
        body: `تم إلغاء التحويل من ${getDepartmentLabel(transfer.sourceDepartment as DepartmentType)}`,
        priority: NotificationPriority.LOW,
        metadata: { transferId: transfer.id },
      });
    }
  } catch (error) {
    console.error('Error sending cancellation notification:', error);
  }

  return { ...transfer, status: 'cancelled', cancellationReason: reason };
}

/**
 * إرجاع تحويل
 */
export async function returnDepartmentTransfer(input: ReturnTransferInput) {
  if (!input.returnReason || input.returnReason.trim().length < 3) {
    throw new Error('يجب كتابة سبب واضح لإرجاع التحويل');
  }

  const transfer = await db
    .select()
    .from(departmentTransfers)
    .where(eq(departmentTransfers.id, input.transferId))
    .get();

  if (!transfer) {
    throw new Error('طلب التحويل غير موجود');
  }

  if (transfer.status === 'forwarded_to_accountant') {
    throw new Error('لا يمكن إرجاع تحويل تم إرساله للمحاسب');
  }

  await db
    .update(departmentTransfers)
    .set({
      status: 'rejected',
      returnReason: input.returnReason,
      returnedBy: input.returnedBy || null,
      returnedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      updatedBy: input.returnedBy || null,
    })
    .where(eq(departmentTransfers.id, input.transferId));

  // إرسال إشعار للمستخدم الذي أنشأ التحويل
  if (transfer.createdBy) {
    try {
      await createSmartNotification({
        userId: transfer.createdBy,
        type: NotificationType.ALERT,
        title: 'تم إرجاع التحويل',
        body: `تم إرجاع التحويل من ${getDepartmentLabel(transfer.targetDepartment as DepartmentType)}: ${input.returnReason}`,
        priority: NotificationPriority.MEDIUM,
        actionUrl: `/department-transfers/${transfer.id}`,
        metadata: { transferId: transfer.id },
      });
    } catch (error) {
      console.error('Error sending notification:', error);
    }
  }

  return { ...transfer, status: 'rejected', returnReason: input.returnReason };
}

/**
 * جلب التحويلات الواردة لإدارة معينة
 */
export async function getIncomingTransfers(department: DepartmentType, status?: TransferStatus | 'all') {
  const conditions: any[] = [eq(departmentTransfers.targetDepartment, department)];

  if (status && status !== 'all') {
    conditions.push(eq(departmentTransfers.status, status));
  }

  return await db
    .select()
    .from(departmentTransfers)
    .where(and(...conditions))
    .orderBy(desc(departmentTransfers.createdAt));
}

/**
 * جلب التحويلات الصادرة من إدارة معينة
 */
export async function getOutgoingTransfers(department: DepartmentType, status?: TransferStatus | 'all') {
  const conditions: any[] = [eq(departmentTransfers.sourceDepartment, department)];

  if (status && status !== 'all') {
    conditions.push(eq(departmentTransfers.status, status));
  }

  return await db
    .select()
    .from(departmentTransfers)
    .where(and(...conditions))
    .orderBy(desc(departmentTransfers.createdAt));
}

/**
 * إضافة تعليق على تحويل
 */
export async function addTransferComment(transferId: number, userId: number, comment: string) {
  // استخراج @mentions من التعليق
  const mentionRegex = /@(\w+)/g;
  const mentions: number[] = [];
  let match;
  
  while ((match = mentionRegex.exec(comment)) !== null) {
    // يمكن البحث عن المستخدمين بالاسم وإضافة ID
    // هذا مثال بسيط - يمكن تحسينه لاحقاً
  }

  const [newComment] = await db
    .insert(departmentTransferComments)
    .values({
      transferId,
      userId,
      comment,
      mentionedUserIds: mentions.length > 0 ? JSON.stringify(mentions) : null,
      createdAt: new Date().toISOString(),
    })
    .returning();

  // إرسال إشعار للمستخدمين المذكورين
  for (const mentionedUserId of mentions) {
    try {
      await createSmartNotification({
        userId: mentionedUserId,
        type: NotificationType.ALERT,
        title: 'تم ذكرك في تعليق',
        body: `تم ذكرك في تعليق على تحويل #${transferId}`,
        priority: NotificationPriority.MEDIUM,
        actionUrl: `/department-transfers/${transferId}`,
        metadata: { transferId, commentId: newComment.id },
      });
    } catch (error) {
      console.error('Error sending mention notification:', error);
    }
  }

  // إرسال إشعار لصاحب التحويل
  const transfer = await db
    .select()
    .from(departmentTransfers)
    .where(eq(departmentTransfers.id, transferId))
    .get();

  if (transfer && transfer.createdBy && transfer.createdBy !== userId) {
    try {
      await createSmartNotification({
        userId: transfer.createdBy,
        type: NotificationType.INFO,
        title: 'تعليق جديد على التحويل',
        body: `تم إضافة تعليق جديد على التحويل #${transferId}`,
        priority: NotificationPriority.LOW,
        actionUrl: `/department-transfers/${transferId}`,
        metadata: { transferId, commentId: newComment.id },
      });
    } catch (error) {
      console.error('Error sending comment notification:', error);
    }
  }

  return newComment;
}

/**
 * جلب تعليقات تحويل معين
 */
export async function getTransferComments(transferId: number) {
  const comments = await db
    .select()
    .from(departmentTransferComments)
    .where(eq(departmentTransferComments.transferId, transferId))
    .orderBy(desc(departmentTransferComments.createdAt));

  // جلب معلومات المستخدمين
  const commentsWithUsers = await Promise.all(
    comments.map(async (comment) => {
      const user = await db
        .select()
        .from(users)
        .where(eq(users.id, comment.userId))
        .get();

      return {
        ...comment,
        user: user ? { id: user.id, name: user.name } : null,
        mentionedUserIds: comment.mentionedUserIds ? JSON.parse(comment.mentionedUserIds) : [],
      };
    })
  );

  return commentsWithUsers;
}

/**
 * جلب إحصائيات أداء الإدارات
 */
export async function getDepartmentPerformanceStats(fromDate?: string, toDate?: string) {
  // جلب جميع التحويلات (يمكن تحسين الفلترة لاحقاً)
  const allTransfers = await db
    .select()
    .from(departmentTransfers)
    .all();

  // تجميع الإحصائيات حسب الإدارة
  const stats: Record<string, any> = {};

  for (const transfer of allTransfers) {
    const dept = transfer.targetDepartment;
    if (!stats[dept]) {
      stats[dept] = {
        department: dept,
        total: 0,
        pending: 0,
        approved: 0,
        rejected: 0,
        cancelled: 0,
        totalAmount: 0,
        avgReviewTime: 0,
      };
    }

    stats[dept].total++;
    stats[dept][transfer.status] = (stats[dept][transfer.status] || 0) + 1;
    stats[dept].totalAmount += transfer.amount;

    if (transfer.reviewedAt && transfer.createdAt) {
      const reviewTime = new Date(transfer.reviewedAt).getTime() - new Date(transfer.createdAt).getTime();
      stats[dept].avgReviewTime = (stats[dept].avgReviewTime || 0) + reviewTime;
    }
  }

  // حساب المتوسطات
  Object.keys(stats).forEach((dept) => {
    const deptStats = stats[dept];
    if (deptStats.approved > 0) {
      deptStats.avgReviewTime = deptStats.avgReviewTime / deptStats.approved / (1000 * 60 * 60); // بالساعات
    }
    deptStats.approvalRate = deptStats.total > 0 ? (deptStats.approved / deptStats.total) * 100 : 0;
  });

  return Object.values(stats);
}

