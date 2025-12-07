import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { leads, leadActivities, leadNotes, leadFollowUps, customers, users } from '../db/schema/index.js';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';
import { eq, and, desc, like, or, sql, gte, lte } from 'drizzle-orm';
import dayjs from 'dayjs';
import { generateCustomerCode } from '../utils/code-generator.js';

const router = Router();

// ============================================
// IMPORTANT: Specific routes MUST come BEFORE dynamic routes (/:id)
// ============================================

// Get all follow-ups with filters (MUST be BEFORE /:id)
router.get('/follow-ups', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { leadId, assignedTo, status: filterStatus, from, to } = req.query;

    let query = db
      .select({
        followUp: leadFollowUps,
        lead: leads,
        assignedUser: users,
        completedByUser: users,
      })
      .from(leadFollowUps)
      .leftJoin(leads, eq(leadFollowUps.leadId, leads.id))
      .leftJoin(users, eq(leadFollowUps.assignedTo, users.id));

    const conditions = [];
    if (leadId) conditions.push(eq(leadFollowUps.leadId, Number(leadId)));
    if (assignedTo) conditions.push(eq(leadFollowUps.assignedTo, Number(assignedTo)));
    if (filterStatus) conditions.push(eq(leadFollowUps.status, filterStatus as any));
    if (from) conditions.push(gte(leadFollowUps.scheduledDate, from as string));
    if (to) conditions.push(lte(leadFollowUps.scheduledDate, to as string));

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    const results = await query.orderBy(leadFollowUps.scheduledDate, leadFollowUps.scheduledTime).all();

    // Transform results to flatten structure
    const followUps = results.map((row: any) => ({
      id: row.followUp.id,
      leadId: row.followUp.leadId,
      assignedTo: row.followUp.assignedTo,
      scheduledDate: row.followUp.scheduledDate,
      scheduledTime: row.followUp.scheduledTime,
      type: row.followUp.type,
      description: row.followUp.description,
      status: row.followUp.status,
      completedAt: row.followUp.completedAt,
      completedBy: row.followUp.completedBy,
      outcome: row.followUp.outcome,
      reminderSent: row.followUp.reminderSent,
      createdAt: row.followUp.createdAt,
      lead: row.lead ? { id: row.lead.id, name: row.lead.name } : null,
      assignedUser: row.assignedUser ? { id: row.assignedUser.id, name: row.assignedUser.name } : null,
      completedByUser: row.completedByUser ? { id: row.completedByUser.id, name: row.completedByUser.name } : null,
    }));

    res.json({ success: true, data: followUps });
  } catch (error: any) {
    console.error('Get follow-ups error:', error);
    console.error('Error details:', error.message, error.stack);
    res.status(500).json({ error: 'Failed to get follow-ups', details: error.message });
  }
});

// Get follow-ups stats (MUST be BEFORE /:id)
router.get('/follow-ups/stats', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const today = dayjs().format('YYYY-MM-DD');
    const { assignedTo } = req.query;

    // Build base conditions
    const buildConditions = (additionalConditions: any[] = []) => {
      const conditions = [...additionalConditions];
      if (assignedTo) {
        conditions.push(eq(leadFollowUps.assignedTo, Number(assignedTo)));
      }
      return conditions.length > 0 ? and(...conditions) : undefined;
    };

    const totalConditions = buildConditions();
    const total = await db.select({ count: sql<number>`count(*)` })
      .from(leadFollowUps)
      .where(totalConditions || undefined)
      .get();

    const pendingConditions = buildConditions([eq(leadFollowUps.status, 'pending')]);
    const pending = await db.select({ count: sql<number>`count(*)` })
      .from(leadFollowUps)
      .where(pendingConditions || undefined)
      .get();

    const completedConditions = buildConditions([eq(leadFollowUps.status, 'completed')]);
    const completed = await db.select({ count: sql<number>`count(*)` })
      .from(leadFollowUps)
      .where(completedConditions || undefined)
      .get();

    const todayConditions = buildConditions([
      eq(leadFollowUps.scheduledDate, today),
      eq(leadFollowUps.status, 'pending')
    ]);
    const todayCount = await db.select({ count: sql<number>`count(*)` })
      .from(leadFollowUps)
      .where(todayConditions || undefined)
      .get();

    const overdueConditions = buildConditions([
      sql`${leadFollowUps.scheduledDate} < ${today}`,
      eq(leadFollowUps.status, 'pending')
    ]);
    const overdue = await db.select({ count: sql<number>`count(*)` })
      .from(leadFollowUps)
      .where(overdueConditions || undefined)
      .get();

    res.json({
      success: true,
      data: {
        total: total?.count || 0,
        pending: pending?.count || 0,
        completed: completed?.count || 0,
        today: todayCount?.count || 0,
        overdue: overdue?.count || 0,
      },
    });
  } catch (error) {
    console.error('Get follow-ups stats error:', error);
    res.status(500).json({ error: 'Failed to get follow-ups stats' });
  }
});

// Get lead stats (MUST be BEFORE /:id)
router.get('/stats', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const total = await db.select({ count: sql<number>`count(*)` })
      .from(leads)
      .get();

    const newLeads = await db.select({ count: sql<number>`count(*)` })
      .from(leads)
      .where(eq(leads.status, 'new'))
      .get();

    const interested = await db.select({ count: sql<number>`count(*)` })
      .from(leads)
      .where(eq(leads.status, 'interested'))
      .get();

    const contacted = await db.select({ count: sql<number>`count(*)` })
      .from(leads)
      .where(eq(leads.status, 'contacted'))
      .get();

    const qualified = await db.select({ count: sql<number>`count(*)` })
      .from(leads)
      .where(eq(leads.status, 'qualified'))
      .get();

    const converted = await db.select({ count: sql<number>`count(*)` })
      .from(leads)
      .where(eq(leads.status, 'converted'))
      .get();

    const lost = await db.select({ count: sql<number>`count(*)` })
      .from(leads)
      .where(eq(leads.status, 'lost'))
      .get();

    const highPriority = await db.select({ count: sql<number>`count(*)` })
      .from(leads)
      .where(eq(leads.priority, 'high'))
      .get();

    res.json({
      success: true,
      data: {
        total: total?.count || 0,
        new: newLeads?.count || 0,
        interested: interested?.count || 0,
        contacted: contacted?.count || 0,
        qualified: qualified?.count || 0,
        converted: converted?.count || 0,
        lost: lost?.count || 0,
        highPriority: highPriority?.count || 0,
      },
    });
  } catch (error) {
    console.error('Get lead stats error:', error);
    res.status(500).json({ error: 'Failed to get lead stats' });
  }
});

// ============================================
// General routes
// ============================================

// Get all leads with filters
router.get('/', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, priority, assignedTo, source, search, from, to } = req.query;

    // Build WHERE clause
    const conditions = [];
    if (status) conditions.push(eq(leads.status, status as any));
    if (priority) conditions.push(eq(leads.priority, priority as any));
    if (assignedTo) conditions.push(eq(leads.assignedTo, Number(assignedTo)));
    if (source) conditions.push(eq(leads.source, source as any));
    if (search) {
      conditions.push(
        or(
          like(leads.name, `%${search}%`),
          like(leads.phone1, `%${search}%`),
          like(leads.email, `%${search}%`)
        )!
      );
    }
    if (from) conditions.push(gte(leads.createdAt, from as string));
    if (to) conditions.push(lte(leads.createdAt, to as string));

    // Get leads
    let leadsQuery = db.select().from(leads);
    if (conditions.length > 0) {
      leadsQuery = leadsQuery.where(and(...conditions)) as any;
    }
    const allLeads = await leadsQuery.orderBy(desc(leads.createdAt)).all();

    // Enrich with related data
    const enrichedLeads = await Promise.all(
      allLeads.map(async (lead) => {
        const assignedUser = lead.assignedTo
          ? await db.select().from(users).where(eq(users.id, lead.assignedTo)).get()
          : null;

        const convertedByUser = lead.convertedBy
          ? await db.select().from(users).where(eq(users.id, lead.convertedBy)).get()
          : null;

        const customer = lead.convertedToCustomerId
          ? await db.select().from(customers).where(eq(customers.id, lead.convertedToCustomerId)).get()
          : null;

        return {
          lead,
          assignedUser,
          convertedByUser, // ✅ مين حوّل
          customer, // ✅ اتحوّل لمين
        };
      })
    );

    res.json({ success: true, data: enrichedLeads });
  } catch (error: any) {
    console.error('Get leads error:', error);
    console.error('Error details:', error.message, error.stack);
    res.status(500).json({ error: 'Failed to get leads', details: error.message });
  }
});

// ============================================
// Dynamic routes (MUST be AFTER specific routes)
// ============================================

// Get lead activities
router.get('/:id/activities', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const activities = await db
      .select({
        activity: leadActivities,
        user: users,
      })
      .from(leadActivities)
      .leftJoin(users, eq(leadActivities.userId, users.id))
      .where(eq(leadActivities.leadId, Number(id)))
      .orderBy(desc(leadActivities.createdAt))
      .all();

    res.json({ success: true, data: activities });
  } catch (error) {
    console.error('Get activities error:', error);
    res.status(500).json({ error: 'Failed to get activities' });
  }
});

// Get lead by ID with full details
router.get('/:id', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const lead = await db
      .select({
        lead: leads,
        assignedUser: users,
      })
      .from(leads)
      .leftJoin(users, eq(leads.assignedTo, users.id))
      .where(eq(leads.id, Number(id)))
      .get();

    if (!lead) {
      res.status(404).json({ error: 'Lead not found' });
      return;
    }

    // Get activities
    const activities = await db
      .select({
        activity: leadActivities,
        user: users,
      })
      .from(leadActivities)
      .leftJoin(users, eq(leadActivities.userId, users.id))
      .where(eq(leadActivities.leadId, Number(id)))
      .orderBy(desc(leadActivities.createdAt))
      .all();

    // Get notes
    const notes = await db
      .select({
        note: leadNotes,
        user: users,
      })
      .from(leadNotes)
      .leftJoin(users, eq(leadNotes.userId, users.id))
      .where(eq(leadNotes.leadId, Number(id)))
      .orderBy(desc(leadNotes.createdAt))
      .all();

    // Get follow-ups
    const followUps = await db
      .select({
        followUp: leadFollowUps,
        assignedUser: users,
      })
      .from(leadFollowUps)
      .leftJoin(users, eq(leadFollowUps.assignedTo, users.id))
      .where(eq(leadFollowUps.leadId, Number(id)))
      .orderBy(desc(leadFollowUps.scheduledDate))
      .all();

    res.json({
      success: true,
      data: {
        ...lead,
        activities,
        notes,
        followUps,
      },
    });
  } catch (error) {
    console.error('Get lead error:', error);
    res.status(500).json({ error: 'Failed to get lead' });
  }
});

// Create lead
router.post('/', authenticate, authorize('customers', 'create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Ensure all tables exist first
    const { ensureSalesTables } = await import('../db/ensure-sales-tables.js');
    ensureSalesTables();
    const { ensureLeadActivitiesTable } = await import('../db/ensure-lead-activities-table.js');
    ensureLeadActivitiesTable();
    
    const {
      name,
      phone1,
      phone2,
      email,
      address,
      source,
      status,
      priority,
      interestedIn,
      budget,
      estimatedValue, // ✅ إضافة القيمة المتوقعة
      travelDate,
      numberOfPeople,
      notes,
      assignedTo,
    } = req.body;

    // Validate required fields
    if (!name || !phone1) {
      res.status(400).json({ error: 'الاسم والهاتف مطلوبان' });
      return;
    }

    // Generate lead code
    const { generateLeadCode } = await import('../utils/code-generator.js');
    const leadCode = generateLeadCode();

    const newLead = await db
      .insert(leads)
      .values({
        leadCode,
        name,
        phone: phone1, // Also set phone for legacy compatibility
        phone1,
        phone2,
        email,
        address,
        source: source || 'phone_call',
        status: status || 'new',
        priority: priority || 'medium',
        interestedIn,
        budget,
        estimatedValue, // ✅ إضافة القيمة المتوقعة
        travelDate,
        numberOfPeople,
        notes,
        assignedTo: assignedTo || req.user!.id,
        assignedBy: req.user!.id,
        assignedAt: new Date().toISOString(),
        createdBy: req.user!.id,
        createdAt: new Date().toISOString(),
      })
      .returning();

    // Get creator user info
    const creator = await db.select().from(users).where(eq(users.id, req.user!.id)).get();

    // Log creation activity
    try {
      await db.insert(leadActivities).values({
        leadId: newLead[0].id,
        userId: req.user!.id,
        type: 'note',
        title: 'تم إنشاء العميل المحتمل',
        description: `تم إنشاء العميل المحتمل بواسطة ${creator?.name || 'مستخدم'}`,
        createdAt: new Date().toISOString(),
      });
    } catch (activityError: any) {
      console.warn('⚠️ Could not log creation activity:', activityError.message);
      // Continue anyway - activity logging is not critical
    }

    // Log initial notes if provided
    if (notes && notes.trim()) {
      try {
        await db.insert(leadActivities).values({
          leadId: newLead[0].id,
          userId: req.user!.id,
          type: 'note',
          title: 'ملاحظة أولية',
          description: notes,
          createdAt: new Date().toISOString(),
        });
      } catch (activityError: any) {
        console.warn('⚠️ Could not log note activity:', activityError.message);
      }
    }

    // Log assignment if different user
    if (assignedTo && assignedTo !== req.user!.id) {
      try {
        const assignedUser = await db.select().from(users).where(eq(users.id, assignedTo)).get();
        await db.insert(leadActivities).values({
          leadId: newLead[0].id,
          userId: req.user!.id,
          type: 'assignment',
          title: 'تم التحويل',
          description: `تم تحويل العميل المحتمل إلى ${assignedUser?.name || 'موظف'}`,
          newAssignee: assignedTo,
          createdAt: new Date().toISOString(),
        });
      } catch (activityError: any) {
        console.warn('⚠️ Could not log assignment activity:', activityError.message);
      }
    }

    res.status(201).json({ success: true, data: newLead[0] });
  } catch (error) {
    console.error('Create lead error:', error);
    res.status(500).json({ error: 'Failed to create lead' });
  }
});

// Update lead
router.put('/:id', authenticate, authorize('customers', 'update'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const {
      name,
      phone1,
      phone2,
      email,
      address,
      source,
      status,
      priority,
      interestedIn,
      budget,
      estimatedValue, // ✅ إضافة القيمة المتوقعة
      travelDate,
      numberOfPeople,
      notes,
      nextFollowUpDate,
      nextFollowUpTime,
      lostReason,
    } = req.body;

    // Get current lead
    const currentLead = await db.select().from(leads).where(eq(leads.id, Number(id))).get();

    if (!currentLead) {
      res.status(404).json({ error: 'Lead not found' });
      return;
    }

    // Update lead
    const updated = await db
      .update(leads)
      .set({
        name,
        phone1,
        phone2,
        email,
        address,
        source,
        status,
        priority,
        interestedIn,
        budget,
        estimatedValue, // ✅ إضافة القيمة المتوقعة
        travelDate,
        numberOfPeople,
        notes,
        nextFollowUpDate,
        nextFollowUpTime,
        lostReason,
        lastContactDate: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
      .where(eq(leads.id, Number(id)))
      .returning();

    // Log status change
    if (status && status !== currentLead.status) {
      await db.insert(leadActivities).values({
        leadId: Number(id),
        userId: req.user!.id,
        type: 'status_change',
        title: 'Status changed',
        description: `Status changed from ${currentLead.status} to ${status}`,
        previousStatus: currentLead.status,
        newStatus: status,
        createdAt: new Date().toISOString(),
      });
    }

    res.json({ success: true, data: updated[0] });
  } catch (error) {
    console.error('Update lead error:', error);
    res.status(500).json({ error: 'Failed to update lead' });
  }
});

// Assign lead to user
router.post('/:id/assign', authenticate, authorize('customers', 'update'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { assignedTo, notes } = req.body;

    const currentLead = await db.select().from(leads).where(eq(leads.id, Number(id))).get();

    if (!currentLead) {
      res.status(404).json({ error: 'Lead not found' });
      return;
    }

    await db
      .update(leads)
      .set({
        assignedTo,
        assignedBy: req.user!.id,
        assignedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
      .where(eq(leads.id, Number(id)));

    // Log activity
    await db.insert(leadActivities).values({
      leadId: Number(id),
      userId: req.user!.id,
      type: 'assignment',
      title: 'Lead reassigned',
      description: notes || `Lead reassigned to user ID ${assignedTo}`,
      previousAssignee: currentLead.assignedTo,
      newAssignee: assignedTo,
      createdAt: new Date().toISOString(),
    });

    res.json({ success: true, message: 'Lead assigned successfully' });
  } catch (error) {
    console.error('Assign lead error:', error);
    res.status(500).json({ error: 'Failed to assign lead' });
  }
});

// Add note to lead
router.post('/:id/notes', authenticate, authorize('customers', 'create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { note, isImportant } = req.body;

    const newNote = await db
      .insert(leadNotes)
      .values({
        leadId: Number(id),
        userId: req.user!.id,
        note,
        isImportant: isImportant || false,
        createdAt: new Date().toISOString(),
      })
      .returning();

    // Log activity
    await db.insert(leadActivities).values({
      leadId: Number(id),
      userId: req.user!.id,
      type: 'note',
      title: 'Note added',
      description: note,
      createdAt: new Date().toISOString(),
    });

    res.status(201).json({ success: true, data: newNote[0] });
  } catch (error) {
    console.error('Add note error:', error);
    res.status(500).json({ error: 'Failed to add note' });
  }
});

// Schedule follow-up
router.post('/:id/follow-ups', authenticate, authorize('customers', 'create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { scheduledDate, scheduledTime, type, description, assignedTo } = req.body;

    const newFollowUp = await db
      .insert(leadFollowUps)
      .values({
        leadId: Number(id),
        assignedTo: assignedTo || req.user!.id,
        scheduledDate,
        scheduledTime,
        type,
        description,
        createdBy: req.user!.id,
        createdAt: new Date().toISOString(),
      })
      .returning();

    // Update lead next follow-up
    await db
      .update(leads)
      .set({
        nextFollowUpDate: scheduledDate,
        nextFollowUpTime: scheduledTime,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(leads.id, Number(id)));

    // Log activity
    await db.insert(leadActivities).values({
      leadId: Number(id),
      userId: req.user!.id,
      type: 'follow_up',
      title: 'Follow-up scheduled',
      description: `Follow-up scheduled for ${scheduledDate} at ${scheduledTime || 'TBD'}`,
      createdAt: new Date().toISOString(),
    });

    res.status(201).json({ success: true, data: newFollowUp[0] });
  } catch (error) {
    console.error('Schedule follow-up error:', error);
    res.status(500).json({ error: 'Failed to schedule follow-up' });
  }
});

// Complete follow-up
router.put('/follow-ups/:id/complete', authenticate, authorize('customers', 'update'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { outcome } = req.body;

    const followUp = await db.select().from(leadFollowUps).where(eq(leadFollowUps.id, Number(id))).get();

    if (!followUp) {
      res.status(404).json({ error: 'Follow-up not found' });
      return;
    }

    await db
      .update(leadFollowUps)
      .set({
        status: 'completed',
        completedAt: new Date().toISOString(),
        completedBy: req.user!.id,
        outcome,
      })
      .where(eq(leadFollowUps.id, Number(id)));

    // Log activity
    await db.insert(leadActivities).values({
      leadId: followUp.leadId,
      userId: req.user!.id,
      type: 'follow_up',
      title: 'Follow-up completed',
      description: outcome || 'Follow-up was completed',
      createdAt: new Date().toISOString(),
    });

    res.json({ success: true, message: 'Follow-up completed' });
  } catch (error) {
    console.error('Complete follow-up error:', error);
    res.status(500).json({ error: 'Failed to complete follow-up' });
  }
});

// Delete follow-up
router.delete('/follow-ups/:id', authenticate, authorize('customers', 'delete'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const followUp = await db.select().from(leadFollowUps).where(eq(leadFollowUps.id, Number(id))).get();

    if (!followUp) {
      res.status(404).json({ error: 'Follow-up not found' });
      return;
    }

    await db.delete(leadFollowUps).where(eq(leadFollowUps.id, Number(id)));

    res.json({ success: true, message: 'Follow-up deleted' });
  } catch (error) {
    console.error('Delete follow-up error:', error);
    res.status(500).json({ error: 'Failed to delete follow-up' });
  }
});

// Convert lead to customer
router.post('/:id/convert', authenticate, authorize('customers', 'create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const lead = await db.select().from(leads).where(eq(leads.id, Number(id))).get();

    if (!lead) {
      res.status(404).json({ error: 'Lead not found' });
      return;
    }

    // Generate customer code
    const customerCode = await generateCustomerCode();

    // Create customer
    const newCustomer = await db
      .insert(customers)
      .values({
        customerCode,
        name: lead.name,
        phone1: lead.phone1,
        phone2: lead.phone2,
        email: lead.email,
        address: lead.address,
        notes: lead.notes,
      })
      .returning();

    // Update lead
    await db
      .update(leads)
      .set({
        status: 'converted',
        convertedToCustomerId: newCustomer[0].id,
        convertedAt: new Date().toISOString(),
        convertedBy: req.user!.id, // ✅ مين حوّل
        updatedAt: new Date().toISOString(),
      })
      .where(eq(leads.id, Number(id)));

    // Log activity
    await db.insert(leadActivities).values({
      leadId: Number(id),
      userId: req.user!.id,
      type: 'status_change',
      title: 'Lead converted',
      description: `Lead converted to customer (ID: ${newCustomer[0].id})`,
      previousStatus: lead.status,
      newStatus: 'converted',
      createdAt: new Date().toISOString(),
    });

    res.json({ success: true, data: newCustomer[0] });
  } catch (error) {
    console.error('Convert lead error:', error);
    res.status(500).json({ error: 'Failed to convert lead' });
  }
});

// Get lead statistics
router.get('/stats/overview', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { from, to } = req.query;

    let query = db.select().from(leads);

    const conditions = [];
    if (from) conditions.push(gte(leads.createdAt, from as string));
    if (to) conditions.push(lte(leads.createdAt, to as string));

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    const allLeads = await query.all();

    const stats = {
      total: allLeads.length,
      new: allLeads.filter(l => l.status === 'new').length,
      contacted: allLeads.filter(l => l.status === 'contacted').length,
      interested: allLeads.filter(l => l.status === 'interested').length,
      qualified: allLeads.filter(l => l.status === 'qualified').length,
      converted: allLeads.filter(l => l.status === 'converted').length,
      lost: allLeads.filter(l => l.status === 'lost').length,
      conversionRate: allLeads.length > 0
        ? ((allLeads.filter(l => l.status === 'converted').length / allLeads.length) * 100).toFixed(2)
        : 0,
      byPriority: {
        urgent: allLeads.filter(l => l.priority === 'urgent').length,
        high: allLeads.filter(l => l.priority === 'high').length,
        medium: allLeads.filter(l => l.priority === 'medium').length,
        low: allLeads.filter(l => l.priority === 'low').length,
      },
      bySource: allLeads.reduce((acc: any, lead) => {
        const source = lead.source || 'unknown';
        acc[source] = (acc[source] || 0) + 1;
        return acc;
      }, {}),
    };

    res.json({ success: true, data: stats });
  } catch (error: any) {
    console.error('Get lead stats error:', error);
    console.error('Error details:', error.message, error.stack);
    res.status(500).json({ error: 'Failed to get lead stats', details: error.message });
  }
});

// Delete lead (Admin Only - Dangerous Operation!)
router.delete('/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Import adminOnly middleware
    const { adminOnly } = await import('../middleware/auth.js');

    // Check if user is Admin - if not, will return 403
    await new Promise<void>((resolve, reject) => {
      adminOnly(req, res, () => resolve());
    });

    // If we reach here, user is Admin
    const { id } = req.params;

    const lead = await db.select().from(leads).where(eq(leads.id, Number(id))).get();

    if (!lead) {
      res.status(404).json({ error: 'Lead not found' });
      return;
    }

    // Check if lead is converted
    if (lead.status === 'converted') {
      res.status(400).json({
        error: 'Cannot delete converted lead. Lead has been converted to a customer.'
      });
      return;
    }

    console.log(`🗑️ Deleting lead #${id} (${lead.name})`);

    // Delete all related data (CASCADE)
    // 1. Delete activities
    const activitiesDeleted = await db.delete(leadActivities).where(eq(leadActivities.leadId, Number(id)));
    console.log(`  ✅ Deleted activities`);

    // 2. Delete notes
    const notesDeleted = await db.delete(leadNotes).where(eq(leadNotes.leadId, Number(id)));
    console.log(`  ✅ Deleted notes`);

    // 3. Delete follow-ups
    const followUpsDeleted = await db.delete(leadFollowUps).where(eq(leadFollowUps.leadId, Number(id)));
    console.log(`  ✅ Deleted follow-ups`);

    // 4. Delete lead
    await db.delete(leads).where(eq(leads.id, Number(id)));
    console.log(`  ✅ Lead deleted`);

    res.json({
      success: true,
      message: 'Lead and all related data deleted successfully'
    });
  } catch (error) {
    console.error('Delete lead error:', error);
    res.status(500).json({ error: 'Failed to delete lead' });
  }
});

export default router;

