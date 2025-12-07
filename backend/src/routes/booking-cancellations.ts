/**
 * Booking Cancellations Routes
 * API endpoints for managing booking cancellations
 */

import { Router, Response } from 'express';
import { db } from '../db/index.js';
import {
  bookingCancellations,
  accountTransactions,
  paymentMethods
} from '../db/schema/payment-methods.js';
import { bookings, customers, payments } from '../db/schema/index.js';
import { authenticate, AuthRequest, authorize } from '../middleware/auth.js';
import { eq, desc, and, gte, lte, sql } from 'drizzle-orm';
import { z } from 'zod';
import dayjs from 'dayjs';

const router = Router();

// =====================================================
// Helper: Generate Cancellation Code
// =====================================================
function generateCancellationCode(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');

  const result = db
    .select({ maxId: sql<number>`MAX(id)` })
    .from(bookingCancellations)
    .get();

  const sequence = (result?.maxId || 0) + 1;

  return `CN-${year}${month}-${String(sequence).padStart(4, '0')}`;
}

// =====================================================
// Helper: Generate Transaction Code
// =====================================================
function generateTransactionCode(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');

  const result = db
    .select({ maxId: sql<number>`MAX(id)` })
    .from(accountTransactions)
    .get();

  const sequence = (result?.maxId || 0) + 1;

  return `TXN-${year}${month}-${String(sequence).padStart(4, '0')}`;
}

// =====================================================
// POST /api/booking-cancellations
// Create new cancellation
// =====================================================
router.post(
  '/',
  authenticate,
  authorize('bookings', 'cancel'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const {
        bookingId,
        cancellationReason,
        deductionAmount = 0,
        deductionReason,
        refundMethodId,
        notes,
      } = req.body;

      if (!bookingId || !cancellationReason) {
        res.status(400).json({
          success: false,
          error: 'البيانات المطلوبة: bookingId, cancellationReason',
        });
        return;
      }

      // Get booking details
      const booking = await db.select().from(bookings).where(eq(bookings.id, bookingId)).get();

      if (!booking) {
        res.status(404).json({
          success: false,
          error: 'الحجز غير موجود',
        });
        return;
      }

      // Check if already cancelled
      const existingCancellation = await db
        .select()
        .from(bookingCancellations)
        .where(eq(bookingCancellations.bookingId, bookingId))
        .get();

      if (existingCancellation) {
        res.status(400).json({
          success: false,
          error: 'هذا الحجز ملغي بالفعل',
        });
        return;
      }

      // Get customer details
      const customer = await db.select().from(customers).where(eq(customers.id, booking.customerId)).get();

      if (!customer) {
        res.status(404).json({
          success: false,
          error: 'العميل غير موجود',
        });
        return;
      }

      // Calculate refund
      const totalPaid = booking.paidAmount;
      const refundAmount = Math.max(0, totalPaid - deductionAmount);

      if (refundAmount < 0) {
        res.status(400).json({
          success: false,
          error: 'مبلغ الخصم أكبر من المبلغ المدفوع',
        });
        return;
      }

      // Get refund method
      let refundMethod = 'cash';
      if (refundMethodId) {
        const method = await db.select().from(paymentMethods).where(eq(paymentMethods.id, refundMethodId)).get();
        if (method) {
          refundMethod = method.type;
        }
      }

      // Generate cancellation code
      const cancellationCode = generateCancellationCode();

      // Create cancellation record
      const [cancellation] = await db
        .insert(bookingCancellations)
        .values({
          bookingId,
          bookingCode: booking.bookingCode,
          cancellationCode,
          cancellationDate: new Date().toISOString(),
          cancellationReason,
          totalPaid,
          refundAmount,
          deductionAmount,
          deductionReason,
          refundMethodId,
          refundMethod,
          customerId: customer.id,
          customerName: customer.name,
          customerPhone: customer.phone1 || customer.phone2,
          tripDate: booking.tripDate,
          location: booking.location,
          totalPrice: booking.totalPrice,
          status: 'completed',
          cancelledBy: req.user?.id,
          approvedBy: req.user?.id,
          approvedAt: new Date().toISOString(),
          notes,
        })
        .returning();

      // If refund amount > 0, create account transaction
      if (refundAmount > 0 && refundMethodId) {
        const refundMethodData = await db
          .select()
          .from(paymentMethods)
          .where(eq(paymentMethods.id, refundMethodId))
          .get();

        if (refundMethodData) {
          const balanceBefore = refundMethodData.currentBalance;
          const balanceAfter = balanceBefore - refundAmount;

          if (balanceAfter < 0) {
            res.status(400).json({
              success: false,
              error: `رصيد ${refundMethodData.name} غير كافٍ للاسترداد`,
            });

            // Rollback cancellation
            await db.delete(bookingCancellations).where(eq(bookingCancellations.id, cancellation.id));
            return;
          }

          const transactionCode = generateTransactionCode();

          // Create transaction
          await db.insert(accountTransactions).values({
            transactionCode,
            paymentMethodId: refundMethodId,
            type: 'out',
            amount: refundAmount,
            balanceBefore,
            balanceAfter,
            referenceType: 'cancellation',
            referenceId: cancellation.id,
            description: `استرداد مبلغ إلغاء الحجز ${booking.bookingCode}`,
            notes: `إلغاء: ${cancellationCode} - ${customer.name}`,
            transactionDate: new Date().toISOString(),
            createdBy: req.user?.id,
          });

          // Update payment method balance
          await db
            .update(paymentMethods)
            .set({
              currentBalance: balanceAfter,
              updatedAt: new Date().toISOString(),
            })
            .where(eq(paymentMethods.id, refundMethodId));
        }
      }

      // Update booking status to cancelled
      await db
        .update(bookings)
        .set({
          status: 'cancelled',
        })
        .where(eq(bookings.id, bookingId));

      res.status(201).json({
        success: true,
        message: 'تم إلغاء الحجز واسترداد المبلغ بنجاح',
        data: cancellation,
      });
    } catch (error: any) {
      console.error('Error creating cancellation:', error);
      res.status(500).json({
        success: false,
        error: 'فشل إلغاء الحجز',
      });
    }
  }
);

// =====================================================
// GET /api/booking-cancellations
// Get all cancellations
// =====================================================
router.get(
  '/',
  authenticate,
  authorize('bookings', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { status, startDate, endDate, page = 1, pageSize = 50 } = req.query;

      let query = db.select().from(bookingCancellations);
      const conditions = [];

      if (status) {
        conditions.push(eq(bookingCancellations.status, status as string));
      }

      if (startDate) {
        conditions.push(gte(bookingCancellations.cancellationDate, startDate as string));
      }

      if (endDate) {
        conditions.push(lte(bookingCancellations.cancellationDate, endDate as string));
      }

      if (conditions.length > 0) {
        query = query.where(and(...conditions)) as any;
      }

      const offset = (parseInt(page as string) - 1) * parseInt(pageSize as string);
      const cancellations = await query
        .orderBy(desc(bookingCancellations.cancellationDate))
        .limit(parseInt(pageSize as string))
        .offset(offset);

      res.json({
        success: true,
        data: cancellations,
        pagination: {
          page: parseInt(page as string),
          pageSize: parseInt(pageSize as string),
        },
      });
    } catch (error: any) {
      console.error('Error fetching cancellations:', error);
      res.status(500).json({
        success: false,
        error: 'فشل جلب الإلغاءات',
      });
    }
  }
);

// =====================================================
// GET /api/booking-cancellations/:id
// Get single cancellation
// =====================================================
router.get(
  '/:id',
  authenticate,
  authorize('bookings', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const id = parseInt(req.params.id);

      const cancellation = await db
        .select()
        .from(bookingCancellations)
        .where(eq(bookingCancellations.id, id))
        .get();

      if (!cancellation) {
        res.status(404).json({
          success: false,
          error: 'الإلغاء غير موجود',
        });
        return;
      }

      // Get related transaction if exists
      const transaction = await db
        .select()
        .from(accountTransactions)
        .where(
          and(
            eq(accountTransactions.referenceType, 'cancellation'),
            eq(accountTransactions.referenceId, id)
          )
        )
        .get();

      res.json({
        success: true,
        data: {
          cancellation,
          transaction,
        },
      });
    } catch (error: any) {
      console.error('Error fetching cancellation:', error);
      res.status(500).json({
        success: false,
        error: 'فشل جلب الإلغاء',
      });
    }
  }
);

// =====================================================
// GET /api/booking-cancellations/stats/summary
// Get cancellations statistics
// =====================================================
router.get(
  '/stats/summary',
  authenticate,
  authorize('bookings', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { startDate, endDate } = req.query;

      const conditions = [];

      if (startDate) {
        conditions.push(gte(bookingCancellations.cancellationDate, startDate as string));
      }

      if (endDate) {
        conditions.push(lte(bookingCancellations.cancellationDate, endDate as string));
      }

      let query = db.select().from(bookingCancellations);

      if (conditions.length > 0) {
        query = query.where(and(...conditions)) as any;
      }

      const cancellations = await query;

      const stats = {
        totalCancellations: cancellations.length,
        totalRefunded: cancellations.reduce((sum, c) => sum + c.refundAmount, 0),
        totalDeductions: cancellations.reduce((sum, c) => sum + c.deductionAmount, 0),
        totalPaidBeforeCancellation: cancellations.reduce((sum, c) => sum + c.totalPaid, 0),
        byStatus: {
          completed: cancellations.filter(c => c.status === 'completed').length,
          pending: cancellations.filter(c => c.status === 'pending').length,
          rejected: cancellations.filter(c => c.status === 'rejected').length,
        },
      };

      res.json({
        success: true,
        data: stats,
      });
    } catch (error: any) {
      console.error('Error fetching cancellation stats:', error);
      res.status(500).json({
        success: false,
        error: 'فشل جلب إحصائيات الإلغاءات',
      });
    }
  }
);

export default router;

