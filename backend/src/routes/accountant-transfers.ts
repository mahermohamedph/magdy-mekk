import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';
import { db } from '../db/index.js';
import { accountantTransfers, users, paymentMethods } from '../db/schema/index.js';
import { and, eq, desc } from 'drizzle-orm';
import {
  AccountantTransferSourceType,
  confirmAccountantTransfer,
  createAccountantTransfer,
  returnAccountantTransfer,
} from '../services/accountant-transfers.js';

const router = Router();

const createTransferSchema = z.object({
  sourceType: z.enum([
    'booking',
    'company_booking',
    'flight_individual',
    'flight_corporate',
    'pilgrimage_hajj',
    'pilgrimage_umrah',
    'visa',
    'bus_private',
    'bus_corporate',
    'b2b_transport',
    'b2b_hajj_umrah_visa',
    'b2b_flight',
    'b2b_room',
  ]),
  sourceId: z.number().int().positive(),
  sourceCode: z.string().min(2).optional(),
  customerName: z.string().min(2).optional(),
  employeeId: z.number().int().positive().optional(),
  amount: z.number().positive(),
  currency: z.string().optional(),
  suggestedPaymentMethodId: z.number().int().positive().optional(),
  notes: z.string().optional(),
  meta: z.record(z.any()).optional(),
});

router.post(
  '/',
  authenticate,
  validate(createTransferSchema),
  async (req: AuthRequest, res: Response) => {
    try {
      const payload = req.body;
      const employeeId = payload.employeeId ?? req.user?.id ?? null;

      const transfer = await createAccountantTransfer({
        sourceType: payload.sourceType as AccountantTransferSourceType,
        sourceId: payload.sourceId,
        sourceCode: payload.sourceCode,
        customerName: payload.customerName,
        employeeId,
        amount: payload.amount,
        currency: payload.currency,
        suggestedPaymentMethodId: payload.suggestedPaymentMethodId,
        notes: payload.notes,
        meta: payload.meta,
        createdBy: req.user?.id,
      });

      res.status(201).json({
        success: true,
        data: transfer,
        message: 'تم إرسال التحويل للمحاسب بنجاح',
      });
    } catch (error: any) {
      console.error('Create accountant transfer error:', error);
      res.status(400).json({
        error: error.message || 'Failed to create transfer',
      });
    }
  }
);

router.get(
  '/',
  authenticate,
  async (req: AuthRequest, res: Response) => {
    try {
      const { status, sourceType } = req.query;

      const conditions = [];

      if (status) {
        conditions.push(eq(accountantTransfers.status, status as string));
      }

      if (sourceType) {
        conditions.push(eq(accountantTransfers.sourceType, sourceType as string));
      }

      let query = db
        .select({
          transfer: accountantTransfers,
          employee: {
            id: users.id,
            name: users.name,
          },
          suggestedMethod: {
            id: paymentMethods.id,
            name: paymentMethods.name,
          },
        })
        .from(accountantTransfers)
        .leftJoin(users, eq(accountantTransfers.employeeId, users.id))
        .leftJoin(paymentMethods, eq(accountantTransfers.suggestedPaymentMethodId, paymentMethods.id));

      if (conditions.length > 0) {
        query = query.where(and(...conditions)) as any;
      }

      const transfersRaw = await query.orderBy(desc(accountantTransfers.createdAt)).all();
      const transfers = transfersRaw.map((row) => {
        let parsedMeta = null;
        try {
          if (row.transfer.meta && typeof row.transfer.meta === 'string') {
            parsedMeta = JSON.parse(row.transfer.meta);
          } else if (row.transfer.meta) {
            parsedMeta = row.transfer.meta; // Already parsed
          }
        } catch (parseError) {
          console.error('Error parsing meta JSON:', parseError);
          parsedMeta = null;
        }
        
        return {
          ...row,
          transfer: {
            ...row.transfer,
            meta: parsedMeta,
          },
        };
      });

      res.json({
        success: true,
        data: transfers,
      });
    } catch (error) {
      console.error('List accountant transfers error:', error);
      res.status(500).json({ error: 'Failed to get transfers' });
    }
  }
);

const confirmSchema = z.object({
  paymentMethodId: z.number().int().positive(),
  amount: z.number().positive().optional(),
  notes: z.string().optional(),
});

router.patch(
  '/:id/confirm',
  authenticate,
  authorize('accounting', 'update'),
  validate(confirmSchema),
  async (req: AuthRequest, res: Response) => {
    try {
      const transferId = parseInt(req.params.id);
      const { paymentMethodId, amount, notes } = req.body;

      const result = await confirmAccountantTransfer({
        transferId,
        paymentMethodId,
        amount,
        accountantNotes: notes,
        confirmedBy: req.user?.id,
      });

      res.json({
        success: true,
        data: result,
        message: 'تم تأكيد التحويل وتسجيله في الخزنة',
      });
    } catch (error: any) {
      console.error('Confirm transfer error:', error);
      res.status(400).json({ error: error.message || 'Failed to confirm transfer' });
    }
  }
);

const returnSchema = z.object({
  reason: z.string().min(3),
});

router.patch(
  '/:id/return',
  authenticate,
  authorize('accounting', 'update'),
  validate(returnSchema),
  async (req: AuthRequest, res: Response) => {
    try {
      const transferId = parseInt(req.params.id);
      const { reason } = req.body;

      const result = await returnAccountantTransfer({
        transferId,
        reason,
        returnedBy: req.user?.id,
      });

      res.json({
        success: true,
        data: result,
        message: 'تم إرجاع التحويل للموظف مع توضيح السبب',
      });
    } catch (error: any) {
      console.error('Return transfer error:', error);
      res.status(400).json({ error: error.message || 'Failed to return transfer' });
    }
  }
);

export default router;


