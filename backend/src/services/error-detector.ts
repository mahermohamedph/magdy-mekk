/**
 * نظام الكشف الذكي عن الأخطاء
 * Smart Error Detection System
 */

import { db } from '../db/index.js';
import * as schema from '../db/schema/index.js';
import { eq, sql, and } from 'drizzle-orm';
import dayjs from 'dayjs';

export interface SystemCheck {
  name: string;
  status: 'ok' | 'warning' | 'error';
  message: string;
  details?: any;
  fix?: string;
}

/**
 * فحص شامل للنظام
 */
export const runSystemHealthCheck = async (): Promise<SystemCheck[]> => {
  const checks: SystemCheck[] = [];

  // 1. Database Connection Check
  try {
    await db.select().from(schema.users).limit(1).all();
    checks.push({
      name: 'Database Connection',
      status: 'ok',
      message: 'قاعدة البيانات متصلة بنجاح',
    });
  } catch (error) {
    checks.push({
      name: 'Database Connection',
      status: 'error',
      message: 'فشل الاتصال بقاعدة البيانات',
      details: error,
      fix: 'تحقق من ملف .env وتأكد من وجود ملف app.db',
    });
  }

  // 2. Check for orphaned records
  const orphanCheck = await checkOrphanedRecords();
  checks.push(...orphanCheck);

  // 3. Check for data integrity
  const integrityCheck = await checkDataIntegrity();
  checks.push(...integrityCheck);

  // 4. Check for missing required data
  const missingDataCheck = await checkMissingData();
  checks.push(...missingDataCheck);

  // 5. Check for system performance issues
  const performanceCheck = await checkPerformanceIssues();
  checks.push(...performanceCheck);

  return checks;
};

/**
 * فحص السجلات اليتيمة (orphaned records)
 */
const checkOrphanedRecords = async (): Promise<SystemCheck[]> => {
  const checks: SystemCheck[] = [];

  try {
    // Check bookings without customers
    const orphanedBookings = await db.select()
      .from(schema.bookings)
      .leftJoin(schema.customers, eq(schema.bookings.customerId, schema.customers.id))
      .where(sql`${schema.customers.id} IS NULL`)
      .all();

    if (orphanedBookings.length > 0) {
      checks.push({
        name: 'Orphaned Bookings',
        status: 'error',
        message: `يوجد ${orphanedBookings.length} حجز بدون عميل مرتبط`,
        details: orphanedBookings,
        fix: 'قم بحذف هذه الحجوزات أو ربطها بعملاء موجودين',
      });
    } else {
      checks.push({
        name: 'Orphaned Bookings',
        status: 'ok',
        message: 'جميع الحجوزات مرتبطة بعملاء',
      });
    }

    // Check payments without bookings
    const orphanedPayments = await db.select()
      .from(schema.payments)
      .leftJoin(schema.bookings, eq(schema.payments.bookingId, schema.bookings.id))
      .where(sql`${schema.bookings.id} IS NULL`)
      .all();

    if (orphanedPayments.length > 0) {
      checks.push({
        name: 'Orphaned Payments',
        status: 'warning',
        message: `يوجد ${orphanedPayments.length} دفعة بدون حجز مرتبط`,
        details: orphanedPayments,
        fix: 'قم بحذف هذه الدفعات أو ربطها بحجوزات موجودة',
      });
    } else {
      checks.push({
        name: 'Orphaned Payments',
        status: 'ok',
        message: 'جميع الدفعات مرتبطة بحجوزات',
      });
    }
  } catch (error) {
    checks.push({
      name: 'Orphaned Records Check',
      status: 'error',
      message: 'فشل فحص السجلات اليتيمة',
      details: error,
    });
  }

  return checks;
};

/**
 * فحص سلامة البيانات
 */
const checkDataIntegrity = async (): Promise<SystemCheck[]> => {
  const checks: SystemCheck[] = [];

  try {
    // Check for bookings with invalid calculations
    const allBookings = await db.select().from(schema.bookings).all();
    const invalidCalculations = allBookings.filter(b => {
      const expected = b.totalPrice - b.paidAmount;
      return Math.abs(b.remainingAmount - expected) > 0.01; // Allow small floating point differences
    });

    if (invalidCalculations.length > 0) {
      checks.push({
        name: 'Booking Calculations',
        status: 'error',
        message: `يوجد ${invalidCalculations.length} حجز بحسابات خاطئة`,
        details: invalidCalculations.map(b => ({
          bookingCode: b.bookingCode,
          totalPrice: b.totalPrice,
          paidAmount: b.paidAmount,
          remainingAmount: b.remainingAmount,
          expected: b.totalPrice - b.paidAmount,
        })),
        fix: 'قم بتصحيح الحسابات المالية لهذه الحجوزات',
      });
    } else {
      checks.push({
        name: 'Booking Calculations',
        status: 'ok',
        message: 'جميع حسابات الحجوزات صحيحة',
      });
    }

    // Check for duplicate customer codes
    const duplicateCodes = await db.select({
      customerCode: schema.customers.customerCode,
      count: sql<number>`count(*)`,
    })
      .from(schema.customers)
      .groupBy(schema.customers.customerCode)
      .having(sql`count(*) > 1`)
      .all();

    if (duplicateCodes.length > 0) {
      checks.push({
        name: 'Duplicate Customer Codes',
        status: 'error',
        message: `يوجد ${duplicateCodes.length} كود عميل مكرر`,
        details: duplicateCodes,
        fix: 'قم بتعديل أكواد العملاء المكررة لجعلها فريدة',
      });
    } else {
      checks.push({
        name: 'Duplicate Customer Codes',
        status: 'ok',
        message: 'جميع أكواد العملاء فريدة',
      });
    }

    // Check for duplicate booking codes
    const duplicateBookingCodes = await db.select({
      bookingCode: schema.bookings.bookingCode,
      count: sql<number>`count(*)`,
    })
      .from(schema.bookings)
      .groupBy(schema.bookings.bookingCode)
      .having(sql`count(*) > 1`)
      .all();

    if (duplicateBookingCodes.length > 0) {
      checks.push({
        name: 'Duplicate Booking Codes',
        status: 'error',
        message: `يوجد ${duplicateBookingCodes.length} كود حجز مكرر`,
        details: duplicateBookingCodes,
        fix: 'قم بتعديل أكواد الحجوزات المكررة لجعلها فريدة',
      });
    } else {
      checks.push({
        name: 'Duplicate Booking Codes',
        status: 'ok',
        message: 'جميع أكواد الحجوزات فريدة',
      });
    }
  } catch (error) {
    checks.push({
      name: 'Data Integrity Check',
      status: 'error',
      message: 'فشل فحص سلامة البيانات',
      details: error,
    });
  }

  return checks;
};

/**
 * فحص البيانات الناقصة
 */
const checkMissingData = async (): Promise<SystemCheck[]> => {
  const checks: SystemCheck[] = [];

  try {
    // Check for admin user
    const adminRole = await db.select()
      .from(schema.roles)
      .where(eq(schema.roles.name, 'Admin'))
      .get();

    if (!adminRole) {
      checks.push({
        name: 'Admin Role',
        status: 'error',
        message: 'دور المدير غير موجود',
        fix: 'قم بتشغيل seed script لإنشاء الأدوار الأساسية',
      });
    } else {
      const adminUsers = await db.select()
        .from(schema.users)
        .where(eq(schema.users.roleId, adminRole.id))
        .all();

      if (adminUsers.length === 0) {
        checks.push({
          name: 'Admin User',
          status: 'error',
          message: 'لا يوجد مستخدم مدير في النظام',
          fix: 'قم بإنشاء مستخدم مدير من صفحة الإعدادات',
        });
      } else {
        checks.push({
          name: 'Admin User',
          status: 'ok',
          message: `يوجد ${adminUsers.length} مستخدم مدير`,
        });
      }
    }

    // Check for permissions
    const permissions = await db.select().from(schema.permissions).all();
    if (permissions.length === 0) {
      checks.push({
        name: 'Permissions',
        status: 'error',
        message: 'لا توجد صلاحيات في النظام',
        fix: 'قم بتشغيل seed script لإنشاء الصلاحيات',
      });
    } else {
      checks.push({
        name: 'Permissions',
        status: 'ok',
        message: `يوجد ${permissions.length} صلاحية`,
      });
    }

    // Check for settings
    const settings = await db.select().from(schema.settings).all();
    if (settings.length === 0) {
      checks.push({
        name: 'System Settings',
        status: 'warning',
        message: 'لا توجد إعدادات في النظام',
        fix: 'قم بتشغيل seed script لإنشاء الإعدادات الافتراضية',
      });
    } else {
      checks.push({
        name: 'System Settings',
        status: 'ok',
        message: `يوجد ${settings.length} إعداد`,
      });
    }
  } catch (error) {
    checks.push({
      name: 'Missing Data Check',
      status: 'error',
      message: 'فشل فحص البيانات الناقصة',
      details: error,
    });
  }

  return checks;
};

/**
 * فحص مشاكل الأداء
 */
const checkPerformanceIssues = async (): Promise<SystemCheck[]> => {
  const checks: SystemCheck[] = [];

  try {
    // Check for old unread notifications
    const oldNotifications = await db.select({ count: sql<number>`count(*)` })
      .from(schema.notifications)
      .where(and(
        eq(schema.notifications.read, false),
        sql`${schema.notifications.createdAt} < ${dayjs().subtract(30, 'days').format('YYYY-MM-DD')}`
      ))
      .get();

    if (oldNotifications && oldNotifications.count > 100) {
      checks.push({
        name: 'Old Notifications',
        status: 'warning',
        message: `يوجد ${oldNotifications.count} إشعار قديم غير مقروء`,
        fix: 'قم بحذف الإشعارات القديمة لتحسين الأداء',
      });
    } else {
      checks.push({
        name: 'Old Notifications',
        status: 'ok',
        message: 'لا توجد إشعارات قديمة متراكمة',
      });
    }

    // Check for large number of pending bookings
    const pendingBookings = await db.select({ count: sql<number>`count(*)` })
      .from(schema.bookings)
      .where(eq(schema.bookings.status, 'pending'))
      .get();

    if (pendingBookings && pendingBookings.count > 50) {
      checks.push({
        name: 'Pending Bookings',
        status: 'warning',
        message: `يوجد ${pendingBookings.count} حجز معلق`,
        details: `عدد كبير من الحجوزات المعلقة قد يشير إلى مشكلة في سير العمل`,
        fix: 'قم بمراجعة الحجوزات المعلقة وتحديثها',
      });
    } else {
      checks.push({
        name: 'Pending Bookings',
        status: 'ok',
        message: `يوجد ${pendingBookings?.count || 0} حجز معلق (عدد طبيعي)`,
      });
    }
  } catch (error) {
    checks.push({
      name: 'Performance Check',
      status: 'error',
      message: 'فشل فحص الأداء',
      details: error,
    });
  }

  return checks;
};

/**
 * إصلاح تلقائي للمشاكل البسيطة
 */
export const autoFixIssues = async (): Promise<{ fixed: number; errors: string[] }> => {
  let fixed = 0;
  const errors: string[] = [];

  try {
    // Fix booking calculations
    const allBookings = await db.select().from(schema.bookings).all();
    for (const booking of allBookings) {
      const expected = booking.totalPrice - booking.paidAmount;
      if (Math.abs(booking.remainingAmount - expected) > 0.01) {
        await db.update(schema.bookings)
          .set({ remainingAmount: expected })
          .where(eq(schema.bookings.id, booking.id));
        fixed++;
      }
    }

    // Delete old read notifications (older than 90 days)
    const deleted = await db.delete(schema.notifications)
      .where(and(
        eq(schema.notifications.read, true),
        sql`${schema.notifications.createdAt} < ${dayjs().subtract(90, 'days').format('YYYY-MM-DD')}`
      ))
      .returning();
    
    fixed += deleted.length;

  } catch (error: any) {
    errors.push(error.message || 'Unknown error');
  }

  return { fixed, errors };
};

export default {
  runSystemHealthCheck,
  autoFixIssues,
};


