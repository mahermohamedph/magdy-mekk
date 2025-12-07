/**
 * نظام التنبيهات الذكي والجبار
 * Smart Notification System
 */

import { db } from '../db/index.js';
import { 
  notifications, 
  bookings, 
  payments, 
  customers, 
  users,
  leads,
  visas,
  tasks,
} from '../db/schema/index.js';
import { eq, lt, lte, gte, and, sql, desc } from 'drizzle-orm';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { getIO } from './socket.js';

dayjs.extend(relativeTime);

// Types of smart notifications
export enum NotificationType {
  // Payment Notifications
  PAYMENT_DUE = 'payment_due',
  PAYMENT_OVERDUE = 'payment_overdue',
  PAYMENT_RECEIVED = 'payment_received',
  PAYMENT_PARTIAL = 'payment_partial',
  
  // Booking Notifications
  BOOKING_CREATED = 'booking_created',
  BOOKING_UPDATED = 'booking_updated',
  BOOKING_CANCELLED = 'booking_cancelled',
  BOOKING_CONFIRMED = 'booking_confirmed',
  
  // Trip Notifications
  TRIP_UPCOMING = 'trip_upcoming',
  TRIP_TODAY = 'trip_today',
  TRIP_TOMORROW = 'trip_tomorrow',
  TRIP_THIS_WEEK = 'trip_this_week',
  
  // Customer Notifications
  CUSTOMER_NEW = 'customer_new',
  CUSTOMER_BIRTHDAY = 'customer_birthday',
  CUSTOMER_INACTIVE = 'customer_inactive',
  CUSTOMER_VIP = 'customer_vip',
  
  // Lead Notifications
  LEAD_NEW = 'lead_new',
  LEAD_HOT = 'lead_hot',
  LEAD_FOLLOW_UP = 'lead_follow_up',
  LEAD_CONVERTED = 'lead_converted',
  
  // Visa Notifications
  VISA_EXPIRING = 'visa_expiring',
  VISA_EXPIRED = 'visa_expired',
  VISA_APPROVED = 'visa_approved',
  VISA_REJECTED = 'visa_rejected',
  
  // Task Notifications
  TASK_DUE = 'task_due',
  TASK_OVERDUE = 'task_overdue',
  TASK_ASSIGNED = 'task_assigned',
  TASK_COMPLETED = 'task_completed',
  
  // System Notifications
  ALERT = 'alert',
  SUCCESS = 'success',
  ERROR = 'error',
  INFO = 'info',
  WARNING = 'warning',
}

export enum NotificationPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent',
}

interface NotificationData {
  userId: number;
  type: NotificationType;
  title: string;
  body: string;
  priority?: NotificationPriority;
  relatedBookingId?: number;
  relatedCustomerId?: number;
  relatedLeadId?: number;
  relatedTaskId?: number;
  actionUrl?: string;
  metadata?: any;
}

/**
 * إنشاء إشعار ذكي
 */
export const createSmartNotification = async (data: NotificationData) => {
  try {
    // Insert notification
    const [notification] = await db.insert(notifications).values({
      userId: data.userId,
      type: data.type,
      title: data.title,
      body: data.body,
      priority: data.priority || NotificationPriority.MEDIUM,
      relatedBookingId: data.relatedBookingId,
      read: false,
    }).returning();

    // Send real-time notification via Socket.IO
    try {
      const io = getIO();
      io.to(`user_${data.userId}`).emit('notification', {
        ...notification,
        actionUrl: data.actionUrl,
        metadata: data.metadata,
      });
    } catch (error) {
      // Socket.IO not initialized yet, skip real-time notification
    }

    return notification;
  } catch (error) {
    console.error('Create smart notification error:', error);
    return null;
  }
};

/**
 * إرسال إشعار لجميع المستخدمين
 */
export const broadcastNotification = async (data: Omit<NotificationData, 'userId'>) => {
  try {
    const allUsers = await db.select().from(users).where(eq(users.isActive, true)).all();

    for (const user of allUsers) {
      await createSmartNotification({
        ...data,
        userId: user.id,
      });
    }
  } catch (error) {
    console.error('Broadcast notification error:', error);
  }
};

/**
 * إرسال إشعار للمديرين فقط
 */
export const notifyAdmins = async (data: Omit<NotificationData, 'userId'>) => {
  try {
    const admins = await db.select()
      .from(users)
      .where(eq(users.isActive, true))
      .all();

    const adminRoleIds = admins
      .filter(u => u.roleId === 1) // Assuming 1 is Admin role
      .map(u => u.id);

    for (const adminId of adminRoleIds) {
      await createSmartNotification({
        ...data,
        userId: adminId,
      });
    }
  } catch (error) {
    console.error('Notify admins error:', error);
  }
};

/**
 * فحص المدفوعات المتأخرة وإرسال تنبيهات
 */
export const checkOverduePayments = async () => {
  try {
    const today = dayjs().format('YYYY-MM-DD');

    // Get bookings with remaining amount > 0 and trip date in the past
    const overdueBookings = await db.select({
      booking: bookings,
      customer: customers,
    })
      .from(bookings)
      .leftJoin(customers, eq(bookings.customerId, customers.id))
      .where(and(
        lt(bookings.tripDate, today),
        sql`${bookings.remainingAmount} > 0`
      ))
      .all();

    for (const { booking, customer } of overdueBookings) {
      await notifyAdmins({
        type: NotificationType.PAYMENT_OVERDUE,
        title: '⚠️ دفعة متأخرة',
        body: `العميل ${customer?.name} لديه دفعة متأخرة ${booking.remainingAmount} جنيه للحجز ${booking.bookingCode}`,
        priority: NotificationPriority.HIGH,
        relatedBookingId: booking.id,
        actionUrl: `/bookings/${booking.id}`,
      });
    }

    console.log(`✅ Checked overdue payments: ${overdueBookings.length} found`);
  } catch (error) {
    console.error('Check overdue payments error:', error);
  }
};

/**
 * فحص الرحلات القادمة وإرسال تنبيهات
 */
export const checkUpcomingTrips = async () => {
  try {
    const today = dayjs();
    const tomorrow = today.add(1, 'day');
    const nextWeek = today.add(7, 'days');

    // Trips today
    const tripsToday = await db.select()
      .from(bookings)
      .where(eq(bookings.tripDate, today.format('YYYY-MM-DD')))
      .all();

    for (const booking of tripsToday) {
      await notifyAdmins({
        type: NotificationType.TRIP_TODAY,
        title: '📅 رحلة اليوم',
        body: `رحلة إلى ${booking.location} اليوم - الحجز ${booking.bookingCode}`,
        priority: NotificationPriority.URGENT,
        relatedBookingId: booking.id,
        actionUrl: `/upcoming-trips`,
      });
    }

    // Trips tomorrow
    const tripsTomorrow = await db.select()
      .from(bookings)
      .where(eq(bookings.tripDate, tomorrow.format('YYYY-MM-DD')))
      .all();

    for (const booking of tripsTomorrow) {
      await notifyAdmins({
        type: NotificationType.TRIP_TOMORROW,
        title: '📆 رحلة غداً',
        body: `رحلة إلى ${booking.location} غداً - الحجز ${booking.bookingCode}`,
        priority: NotificationPriority.HIGH,
        relatedBookingId: booking.id,
        actionUrl: `/upcoming-trips`,
      });
    }

    // Trips this week
    const tripsThisWeek = await db.select()
      .from(bookings)
      .where(and(
        gte(bookings.tripDate, today.format('YYYY-MM-DD')),
        lte(bookings.tripDate, nextWeek.format('YYYY-MM-DD'))
      ))
      .all();

    console.log(`✅ Checked upcoming trips: Today=${tripsToday.length}, Tomorrow=${tripsTomorrow.length}, This week=${tripsThisWeek.length}`);
  } catch (error) {
    console.error('Check upcoming trips error:', error);
  }
};

/**
 * فحص المهام المتأخرة
 */
export const checkOverdueTasks = async () => {
  try {
    const today = dayjs().format('YYYY-MM-DD');

    const overdueTasks = await db.select()
      .from(tasks)
      .where(and(
        lt(tasks.dueDate, today),
        sql`${tasks.status} != 'completed'`
      ))
      .all();

    for (const task of overdueTasks) {
      await createSmartNotification({
        userId: task.assignedTo,
        type: NotificationType.TASK_OVERDUE,
        title: '⏰ مهمة متأخرة',
        body: `المهمة "${task.title}" متأخرة عن الموعد المحدد`,
        priority: NotificationPriority.HIGH,
        relatedTaskId: task.id,
        actionUrl: `/tasks`,
      });
    }

    console.log(`✅ Checked overdue tasks: ${overdueTasks.length} found`);
  } catch (error) {
    console.error('Check overdue tasks error:', error);
  }
};

/**
 * فحص التأشيرات منتهية الصلاحية
 */
export const checkExpiringVisas = async () => {
  try {
    const today = dayjs();
    const next30Days = today.add(30, 'days');

    const expiringVisas = await db.select()
      .from(visas)
      .where(and(
        gte(visas.expiryDate, today.format('YYYY-MM-DD')),
        lte(visas.expiryDate, next30Days.format('YYYY-MM-DD'))
      ))
      .all();

    for (const visa of expiringVisas) {
      await notifyAdmins({
        type: NotificationType.VISA_EXPIRING,
        title: '⚠️ تأشيرة قاربت على الانتهاء',
        body: `تأشيرة ${visa.type} ستنتهي في ${dayjs(visa.expiryDate).fromNow()}`,
        priority: NotificationPriority.MEDIUM,
        actionUrl: `/visas`,
      });
    }

    console.log(`✅ Checked expiring visas: ${expiringVisas.length} found`);
  } catch (error) {
    console.error('Check expiring visas error:', error);
  }
};

/**
 * فحص العملاء الغير نشطين
 */
export const checkInactiveCustomers = async () => {
  try {
    const sixMonthsAgo = dayjs().subtract(6, 'months').format('YYYY-MM-DD');

    // Get customers with no bookings in last 6 months
    const inactiveCustomers = await db.select({
      customer: customers,
    })
      .from(customers)
      .leftJoin(bookings, eq(customers.id, bookings.customerId))
      .where(sql`${bookings.id} IS NULL OR ${bookings.createdAt} < ${sixMonthsAgo}`)
      .groupBy(customers.id)
      .all();

    if (inactiveCustomers.length > 0) {
      await notifyAdmins({
        type: NotificationType.CUSTOMER_INACTIVE,
        title: '📊 عملاء غير نشطين',
        body: `لديك ${inactiveCustomers.length} عميل غير نشط منذ 6 أشهر`,
        priority: NotificationPriority.LOW,
        actionUrl: `/crm`,
      });
    }

    console.log(`✅ Checked inactive customers: ${inactiveCustomers.length} found`);
  } catch (error) {
    console.error('Check inactive customers error:', error);
  }
};

/**
 * فحص العملاء المحتملين الذين يحتاجون متابعة
 */
export const checkLeadsFollowUp = async () => {
  try {
    const threeDaysAgo = dayjs().subtract(3, 'days').format('YYYY-MM-DD');

    const staleLeads = await db.select()
      .from(leads)
      .where(and(
        sql`${leads.status} = 'new' OR ${leads.status} = 'contacted'`,
        lt(leads.createdAt, threeDaysAgo)
      ))
      .all();

    for (const lead of staleLeads) {
      if (lead.assignedTo) {
        await createSmartNotification({
          userId: lead.assignedTo,
          type: NotificationType.LEAD_FOLLOW_UP,
          title: '👤 عميل محتمل يحتاج متابعة',
          body: `العميل المحتمل ${lead.name} يحتاج إلى متابعة`,
          priority: NotificationPriority.MEDIUM,
          relatedLeadId: lead.id,
          actionUrl: `/leads`,
        });
      }
    }

    console.log(`✅ Checked leads follow-up: ${staleLeads.length} found`);
  } catch (error) {
    console.error('Check leads follow-up error:', error);
  }
};

/**
 * تشغيل جميع الفحوصات الذكية
 */
export const runAllSmartChecks = async () => {
  console.log('🚀 Running all smart notification checks...');
  
  await Promise.all([
    checkOverduePayments(),
    checkUpcomingTrips(),
    checkOverdueTasks(),
    checkExpiringVisas(),
    checkInactiveCustomers(),
    checkLeadsFollowUp(),
  ]);

  console.log('✅ All smart checks completed!');
};

/**
 * إشعار عند إنشاء حجز جديد
 */
export const notifyBookingCreated = async (bookingId: number, customerName: string, bookingCode: string) => {
  await notifyAdmins({
    type: NotificationType.BOOKING_CREATED,
    title: '✅ حجز جديد',
    body: `تم إنشاء حجز جديد ${bookingCode} للعميل ${customerName}`,
    priority: NotificationPriority.MEDIUM,
    relatedBookingId: bookingId,
    actionUrl: `/bookings/${bookingId}`,
  });
};

/**
 * إشعار عند استلام دفعة
 */
export const notifyPaymentReceived = async (
  bookingId: number,
  amount: number,
  bookingCode: string,
  userId: number
) => {
  await createSmartNotification({
    userId,
    type: NotificationType.PAYMENT_RECEIVED,
    title: '💰 تم استلام دفعة',
    body: `تم استلام دفعة ${amount} جنيه للحجز ${bookingCode}`,
    priority: NotificationPriority.MEDIUM,
    relatedBookingId: bookingId,
    actionUrl: `/bookings/${bookingId}`,
  });
};

/**
 * إشعار عند تعيين مهمة
 */
export const notifyTaskAssigned = async (taskId: number, userId: number, taskTitle: string, assignedBy: string) => {
  await createSmartNotification({
    userId,
    type: NotificationType.TASK_ASSIGNED,
    title: '📋 مهمة جديدة',
    body: `تم تعيين مهمة جديدة لك: "${taskTitle}" من قبل ${assignedBy}`,
    priority: NotificationPriority.HIGH,
    relatedTaskId: taskId,
    actionUrl: `/tasks`,
  });
};

/**
 * إشعار عند تحويل عميل محتمل
 */
export const notifyLeadConverted = async (leadName: string, customerCode: string, convertedBy: number) => {
  await createSmartNotification({
    userId: convertedBy,
    type: NotificationType.LEAD_CONVERTED,
    title: '🎉 تم تحويل عميل محتمل',
    body: `تم تحويل ${leadName} إلى عميل برقم ${customerCode}`,
    priority: NotificationPriority.MEDIUM,
    actionUrl: `/crm`,
  });
};

export default {
  createSmartNotification,
  broadcastNotification,
  notifyAdmins,
  runAllSmartChecks,
  notifyBookingCreated,
  notifyPaymentReceived,
  notifyTaskAssigned,
  notifyLeadConverted,
};

