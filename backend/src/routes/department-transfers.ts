import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';
import {
  createDepartmentTransfer,
  reviewDepartmentTransfer,
  forwardToAccountant,
  returnDepartmentTransfer,
  cancelDepartmentTransfer,
  addTransferComment,
  getTransferComments,
  getDepartmentPerformanceStats,
  getIncomingTransfers,
  getOutgoingTransfers,
  DepartmentType,
  SourceType,
  TransferStatus,
} from '../services/department-transfers.js';
import { db } from '../db/index.js';
import { departmentTransfers, users } from '../db/schema/index.js';
import { eq, and } from 'drizzle-orm';

const router = Router();

const createTransferSchema = z.object({
  sourceDepartment: z.enum(['bookings', 'hotels', 'flights', 'buses', 'internal_trips', 'pilgrimage', 'sales', 'b2b']),
  sourceType: z.enum([
    'booking',
    'room_booking',
    'flight_booking',
    'bus_booking',
    'internal_trip',
    'hajj',
    'umrah',
    'visa',
    'b2b_room',
    'b2b_transport',
    'b2b_flight',
    'b2b_hajj_umrah_visa',
  ]),
  sourceId: z.number().int().positive(),
  sourceCode: z.string().optional(),
  customerName: z.string().optional(),
  customerId: z.number().int().positive().optional(),
  targetDepartment: z.union([
    z.enum(['hotels', 'flights', 'buses', 'internal_trips', 'pilgrimage', 'sales', 'b2b', 'accountant']),
    z.array(z.enum(['hotels', 'flights', 'buses', 'internal_trips', 'pilgrimage', 'sales', 'b2b', 'accountant'])),
  ]),
  targetType: z.string().optional(),
  amount: z.number().positive(),
  currency: z.string().optional(),
  notes: z.string().optional(),
  transferReason: z.string().optional(),
  priority: z.enum(['urgent', 'normal', 'low']).optional(),
  deadline: z.string().optional(),
  meta: z.record(z.any()).optional(),
});

const reviewTransferSchema = z.object({
  status: z.enum(['approved', 'rejected']),
  reviewNotes: z.string().optional(),
});

const forwardToAccountantSchema = z.object({
  suggestedPaymentMethodId: z.number().int().positive().optional(),
  notes: z.string().optional(),
});

const returnTransferSchema = z.object({
  returnReason: z.string().min(3),
});

const cancelTransferSchema = z.object({
  reason: z.string().min(3),
});

const addCommentSchema = z.object({
  comment: z.string().min(1),
});

// إنشاء تحويل بين إدارتين
router.post('/', authenticate, validate(createTransferSchema), async (req: AuthRequest, res: Response) => {
  try {
    const transfer = await createDepartmentTransfer({
      ...req.body,
      createdBy: req.user?.id,
    });

    res.status(201).json({
      success: true,
      data: transfer,
      message: 'تم إرسال التحويل بنجاح',
    });
  } catch (error: any) {
    console.error('Create department transfer error:', error);
    res.status(400).json({
      error: error.message || 'Failed to create transfer',
    });
  }
});

// جلب التحويلات الواردة لإدارة معينة
router.get('/incoming/:department', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { department } = req.params;
    const { status } = req.query;

    const transfers = await getIncomingTransfers(
      department as DepartmentType,
      status as TransferStatus | undefined
    );

    // جلب معلومات المستخدمين
    const transfersWithUsers = await Promise.all(
      transfers.map(async (transfer) => {
        const createdByUser = transfer.createdBy
          ? await db.select().from(users).where(eq(users.id, transfer.createdBy)).get()
          : null;
        const reviewedByUser = transfer.reviewedBy
          ? await db.select().from(users).where(eq(users.id, transfer.reviewedBy)).get()
          : null;
        const returnedByUser = transfer.returnedBy
          ? await db.select().from(users).where(eq(users.id, transfer.returnedBy)).get()
          : null;
        const cancelledByUser = transfer.cancelledBy
          ? await db.select().from(users).where(eq(users.id, transfer.cancelledBy)).get()
          : null;

        return {
          ...transfer,
          createdByUser: createdByUser ? { id: createdByUser.id, name: createdByUser.name } : null,
          reviewedByUser: reviewedByUser ? { id: reviewedByUser.id, name: reviewedByUser.name } : null,
          returnedByUser: returnedByUser ? { id: returnedByUser.id, name: returnedByUser.name } : null,
          cancelledByUser: cancelledByUser ? { id: cancelledByUser.id, name: cancelledByUser.name } : null,
          meta: transfer.meta ? JSON.parse(transfer.meta) : null,
        };
      })
    );

    res.json({
      success: true,
      data: transfersWithUsers,
    });
  } catch (error: any) {
    console.error('Get incoming transfers error:', error);
    res.status(500).json({
      error: error.message || 'Failed to get incoming transfers',
    });
  }
});

// جلب التحويلات الصادرة من إدارة معينة
router.get('/outgoing/:department', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { department } = req.params;
    const { status } = req.query;

    const transfers = await getOutgoingTransfers(
      department as DepartmentType,
      status as TransferStatus | undefined
    );

    // جلب معلومات المستخدمين
    const transfersWithUsers = await Promise.all(
      transfers.map(async (transfer) => {
        const createdByUser = transfer.createdBy
          ? await db.select().from(users).where(eq(users.id, transfer.createdBy)).get()
          : null;
        const reviewedByUser = transfer.reviewedBy
          ? await db.select().from(users).where(eq(users.id, transfer.reviewedBy)).get()
          : null;
        const returnedByUser = transfer.returnedBy
          ? await db.select().from(users).where(eq(users.id, transfer.returnedBy)).get()
          : null;
        const cancelledByUser = transfer.cancelledBy
          ? await db.select().from(users).where(eq(users.id, transfer.cancelledBy)).get()
          : null;

        return {
          ...transfer,
          createdByUser: createdByUser ? { id: createdByUser.id, name: createdByUser.name } : null,
          reviewedByUser: reviewedByUser ? { id: reviewedByUser.id, name: reviewedByUser.name } : null,
          returnedByUser: returnedByUser ? { id: returnedByUser.id, name: returnedByUser.name } : null,
          cancelledByUser: cancelledByUser ? { id: cancelledByUser.id, name: cancelledByUser.name } : null,
          meta: transfer.meta ? JSON.parse(transfer.meta) : null,
        };
      })
    );

    res.json({
      success: true,
      data: transfersWithUsers,
    });
  } catch (error: any) {
    console.error('Get outgoing transfers error:', error);
    res.status(500).json({
      error: error.message || 'Failed to get outgoing transfers',
    });
  }
});

// جلب تحويل معين
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const transfer = await db
      .select()
      .from(departmentTransfers)
      .where(eq(departmentTransfers.id, parseInt(id)))
      .get();

    if (!transfer) {
      res.status(404).json({ error: 'Transfer not found' });
      return;
    }

    // جلب معلومات المستخدمين
    const createdByUser = transfer.createdBy
      ? await db.select().from(users).where(eq(users.id, transfer.createdBy)).get()
      : null;
    const reviewedByUser = transfer.reviewedBy
      ? await db.select().from(users).where(eq(users.id, transfer.reviewedBy)).get()
      : null;
    const returnedByUser = transfer.returnedBy
      ? await db.select().from(users).where(eq(users.id, transfer.returnedBy)).get()
      : null;
    const cancelledByUser = transfer.cancelledBy
      ? await db.select().from(users).where(eq(users.id, transfer.cancelledBy)).get()
      : null;

    res.json({
      success: true,
      data: {
        ...transfer,
        createdByUser: createdByUser ? { id: createdByUser.id, name: createdByUser.name } : null,
        reviewedByUser: reviewedByUser ? { id: reviewedByUser.id, name: reviewedByUser.name } : null,
        returnedByUser: returnedByUser ? { id: returnedByUser.id, name: returnedByUser.name } : null,
        cancelledByUser: cancelledByUser ? { id: cancelledByUser.id, name: cancelledByUser.name } : null,
        meta: transfer.meta ? JSON.parse(transfer.meta) : null,
      },
    });
  } catch (error: any) {
    console.error('Get transfer error:', error);
    res.status(500).json({
      error: error.message || 'Failed to get transfer',
    });
  }
});

// مراجعة تحويل (موافقة أو رفض)
router.patch('/:id/review', authenticate, validate(reviewTransferSchema), async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { status, reviewNotes } = req.body;

    const transfer = await reviewDepartmentTransfer({
      transferId: parseInt(id),
      status,
      reviewNotes,
      reviewedBy: req.user?.id,
    });

    res.json({
      success: true,
      data: transfer,
      message: status === 'approved' ? 'تم الموافقة على التحويل' : 'تم رفض التحويل',
    });
  } catch (error: any) {
    console.error('Review transfer error:', error);
    res.status(400).json({
      error: error.message || 'Failed to review transfer',
    });
  }
});

// تحويل للمحاسب بعد الموافقة
router.patch('/:id/forward-to-accountant', authenticate, validate(forwardToAccountantSchema), async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { suggestedPaymentMethodId, notes } = req.body;

    const transfer = await forwardToAccountant({
      transferId: parseInt(id),
      suggestedPaymentMethodId,
      notes,
      forwardedBy: req.user?.id,
    });

    res.json({
      success: true,
      data: transfer,
      message: 'تم إرسال التحويل للمحاسب بنجاح',
    });
  } catch (error: any) {
    console.error('Forward to accountant error:', error);
    res.status(400).json({
      error: error.message || 'Failed to forward to accountant',
    });
  }
});

// إرجاع تحويل
router.patch('/:id/return', authenticate, validate(returnTransferSchema), async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { returnReason } = req.body;

    const transfer = await returnDepartmentTransfer({
      transferId: parseInt(id),
      returnReason,
      returnedBy: req.user?.id,
    });

    res.json({
      success: true,
      data: transfer,
      message: 'تم إرجاع التحويل بنجاح',
    });
  } catch (error: any) {
    console.error('Return transfer error:', error);
    res.status(400).json({
      error: error.message || 'Failed to return transfer',
    });
  }
});

// إلغاء تحويل (قبل المراجعة)
router.patch('/:id/cancel', authenticate, validate(cancelTransferSchema), async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const transfer = await cancelDepartmentTransfer(
      parseInt(id),
      reason,
      req.user?.id
    );

    res.json({
      success: true,
      data: transfer,
      message: 'تم إلغاء التحويل بنجاح',
    });
  } catch (error: any) {
    console.error('Cancel transfer error:', error);
    res.status(400).json({
      error: error.message || 'Failed to cancel transfer',
    });
  }
});

// إضافة تعليق على تحويل
router.post('/:id/comments', authenticate, validate(addCommentSchema), async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { comment } = req.body;

    const newComment = await addTransferComment(
      parseInt(id),
      req.user?.id || 0,
      comment
    );

    res.status(201).json({
      success: true,
      data: newComment,
      message: 'تم إضافة التعليق بنجاح',
    });
  } catch (error: any) {
    console.error('Add comment error:', error);
    res.status(400).json({
      error: error.message || 'Failed to add comment',
    });
  }
});

// جلب تعليقات تحويل
router.get('/:id/comments', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const comments = await getTransferComments(parseInt(id));

    res.json({
      success: true,
      data: comments,
    });
  } catch (error: any) {
    console.error('Get comments error:', error);
    res.status(500).json({
      error: error.message || 'Failed to get comments',
    });
  }
});

// جلب إحصائيات أداء الإدارات
router.get('/stats/performance', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { fromDate, toDate } = req.query;
    const stats = await getDepartmentPerformanceStats(
      fromDate as string | undefined,
      toDate as string | undefined
    );

    res.json({
      success: true,
      data: stats,
    });
  } catch (error: any) {
    console.error('Get performance stats error:', error);
    res.status(500).json({
      error: error.message || 'Failed to get performance stats',
    });
  }
});

export default router;

