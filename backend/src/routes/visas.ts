import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { visaTypes, visaApplications, supplierTransactions } from '../db/schema/pilgrimage.js';
import { eq, desc, and, like } from 'drizzle-orm';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

interface AuthRequest extends Request {
  user?: any;
}

/**
 * ============================================
 * VISA MANAGEMENT API
 * APIs لإدارة التأشيرات
 * ============================================
 */

// ====================== VISA TYPES (أنواع التأشيرات) ======================

// GET /types - List all visa types
router.get('/types', authenticate, async (req: any, res: Response): Promise<void> => {
  try {
    const { country, isActive } = req.query;
    const conditions = [];

    if (country) conditions.push(eq(visaTypes.country, country as string));
    if (isActive !== undefined) conditions.push(eq(visaTypes.isActive, Number(isActive)));

    const types = await db.select()
      .from(visaTypes)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .all();

    res.json({ success: true, data: types });
  } catch (error) {
    console.error('Get visa types error:', error);
    res.status(500).json({ error: 'Failed to get visa types' });
  }
});

// POST /types - Create visa type
router.post('/types', authenticate, authorize('settings', 'update'), async (req: any, res: Response): Promise<void> => {
  try {
    const data = req.body;

    const newType = await db.insert(visaTypes).values({
      name: data.name,
      nameEn: data.nameEn,
      country: data.country,
      durationDays: data.durationDays,
      processingDays: data.processingDays,
      sellingPrice: data.sellingPrice,
      supplierCost: data.supplierCost,
      profit: (data.sellingPrice || 0) - (data.supplierCost || 0),
      requiredDocuments: JSON.stringify(data.requiredDocuments || []),
      notes: data.notes,
      createdAt: new Date().toISOString(),
    }).returning().get();

    res.status(201).json({ success: true, data: newType });
  } catch (error) {
    console.error('Create visa type error:', error);
    res.status(500).json({ error: 'Failed to create visa type' });
  }
});

// ====================== VISA APPLICATIONS (طلبات التأشيرات) ======================

// GET /applications - List all applications
router.get('/applications', authenticate, async (req: any, res: Response): Promise<void> => {
  try {
    const { status, search } = req.query;
    const conditions = [];

    if (status) conditions.push(eq(visaApplications.status, status as string));
    if (search) conditions.push(like(visaApplications.applicantName, `%${search}%`));

    const applications = await db.select()
      .from(visaApplications)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(visaApplications.createdAt))
      .all();

    res.json({ success: true, data: applications });
  } catch (error: any) {
    console.error('Get applications error:', error);
    console.error('Error details:', error.message, error.stack);
    res.status(500).json({ error: 'Failed to get applications', details: error.message });
  }
});

// GET /applications/:id - Get application details
router.get('/applications/:id', authenticate, async (req: any, res: Response): Promise<void> => {
  try {
    const id = Number(req.params.id);

    const application = await db.select().from(visaApplications).where(eq(visaApplications.id, id)).get();
    if (!application) {
      res.status(404).json({ error: 'Application not found' });
      return;
    }

    const visaType = await db.select().from(visaTypes).where(eq(visaTypes.id, application.visaTypeId)).get();

    res.json({ success: true, data: { ...application, visaType } });
  } catch (error) {
    console.error('Get application error:', error);
    res.status(500).json({ error: 'Failed to get application' });
  }
});

// POST /applications - Create new application
router.post('/applications', authenticate, authorize('bookings', 'create'), async (req: any, res: Response): Promise<void> => {
  try {
    const data = req.body;
    const applicationNumber = `VISA${Date.now()}${Math.random().toString(36).substr(2, 4).toUpperCase()}`;

    // Get visa type details
    const visaType = await db.select().from(visaTypes).where(eq(visaTypes.id, data.visaTypeId)).get();
    if (!visaType) {
      res.status(404).json({ error: 'Visa type not found' });
      return;
    }

    const sellingPrice = data.sellingPrice || visaType.sellingPrice || 0;
    const supplierCost = data.supplierCost || visaType.supplierCost || 0;
    const profit = sellingPrice - supplierCost;
    const paidAmount = data.paidAmount || 0;
    const remainingAmount = sellingPrice - paidAmount;

    const newApplication = await db.insert(visaApplications).values({
      applicationNumber,
      applicationDate: new Date().toISOString().split('T')[0],
      visaTypeId: data.visaTypeId,
      applicantName: data.applicantName,
      gender: data.gender,
      dateOfBirth: data.dateOfBirth,
      nationality: data.nationality,
      passportNumber: data.passportNumber,
      passportExpiry: data.passportExpiry,
      phone: data.phone,
      email: data.email,
      address: data.address,
      travelPurpose: data.travelPurpose,
      intendedArrival: data.intendedArrival,
      intendedDeparture: data.intendedDeparture,
      sellingPrice,
      supplierCost,
      profit,
      paidAmount,
      remainingAmount,
      paymentStatus: paidAmount >= sellingPrice ? 'paid' : paidAmount > 0 ? 'partial' : 'unpaid',
      paymentMethodId: data.paymentMethodId,
      supplierId: data.supplierId,
      supplierName: data.supplierName,
      notes: data.notes,
      createdBy: req.user?.id,
      createdAt: new Date().toISOString(),
    }).returning().get();

    // Create supplier transaction if supplier specified
    if (data.supplierId && supplierCost > 0) {
      await db.insert(supplierTransactions).values({
        supplierId: data.supplierId,
        transactionType: 'visa_application',
        transactionDate: new Date().toISOString(),
        referenceType: 'visa_application',
        referenceId: newApplication.id,
        credit: supplierCost, // We owe them
        debit: 0,
        description: `تأشيرة ${visaType.name} - ${data.applicantName}`,
        createdBy: req.user?.id,
        createdAt: new Date().toISOString(),
      });
    }

    if (paidAmount > 0) {
      console.log(`🧾 Visa application ${applicationNumber} has upfront payment (${paidAmount} ج) pending accountant approval.`);
    }

    res.status(201).json({ success: true, data: newApplication, message: 'Application created successfully' });
  } catch (error) {
    console.error('Create application error:', error);
    res.status(500).json({ error: 'Failed to create application' });
  }
});

// PUT /applications/:id - Update application
router.put('/applications/:id', authenticate, authorize('bookings', 'update'), async (req: any, res: Response): Promise<void> => {
  try {
    const id = Number(req.params.id);
    const data = req.body;

    const updated = await db.update(visaApplications)
      .set({ ...data, updatedAt: new Date().toISOString() })
      .where(eq(visaApplications.id, id))
      .returning()
      .get();

    res.json({ success: true, data: updated });
  } catch (error) {
    console.error('Update application error:', error);
    res.status(500).json({ error: 'Failed to update application' });
  }
});

// PUT /applications/:id/status - Update application status
router.put('/applications/:id/status', authenticate, authorize('bookings', 'update'), async (req: any, res: Response): Promise<void> => {
  try {
    const id = Number(req.params.id);
    const { status, notes } = req.body;

    const updated = await db.update(visaApplications)
      .set({
        status,
        notes,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(visaApplications.id, id))
      .returning()
      .get();

    res.json({ success: true, data: updated, message: `Status updated to: ${status}` });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ error: 'Failed to update status' });
  }
});

// GET /stats - Get visa statistics
router.get('/stats', authenticate, async (req: any, res: Response): Promise<void> => {
  try {
    const applications = await db.select().from(visaApplications).all();

    const stats = {
      total: applications.length,
      pending: applications.filter(a => a.status === 'pending').length,
      approved: applications.filter(a => a.status === 'approved').length,
      rejected: applications.filter(a => a.status === 'rejected').length,
      issued: applications.filter(a => a.status === 'issued').length,
      delivered: applications.filter(a => a.status === 'delivered').length,
      totalRevenue: applications.reduce((sum, a) => sum + (a.sellingPrice || 0), 0),
      totalCost: applications.reduce((sum, a) => sum + (a.supplierCost || 0), 0),
      totalProfit: applications.reduce((sum, a) => sum + (a.profit || 0), 0),
    };

    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

export default router;
