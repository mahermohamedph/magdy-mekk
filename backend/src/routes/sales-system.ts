import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { leads, leadAssignments, salesDailyStats, users, bookings, roles } from '../db/schema/index.js';
import { leadActivities } from '../db/schema/leads.js';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';
import { eq, and, sql, desc, gte, lte, isNull, or, isNotNull } from 'drizzle-orm';
import dayjs from 'dayjs';

const router = Router();

// ============================================
// Helper Functions
// ============================================

/**
 * Update daily stats for a sales user
 * تحديث الإحصائيات اليومية
 */
async function updateDailyStats(tx: any, salesUserId: number, date: string, updates: any) {
  try {
    // Check if stats exist for this day
    const existingStats = await tx.select()
      .from(salesDailyStats)
      .where(and(
        eq(salesDailyStats.salesUserId, salesUserId),
        eq(salesDailyStats.statsDate, date)
      ))
      .get();

    if (existingStats) {
      // Update existing stats
      const updateQuery: any = {
        updatedAt: new Date().toISOString(),
      };

      // Increment values
      for (const [key, value] of Object.entries(updates)) {
        if (typeof value === 'number') {
          updateQuery[key] = sql`${salesDailyStats[key as keyof typeof salesDailyStats]} + ${value}`;
        }
      }

      await tx.update(salesDailyStats)
        .set(updateQuery)
        .where(eq(salesDailyStats.id, existingStats.id));
    } else {
      // Create new stats entry
      await tx.insert(salesDailyStats).values({
        salesUserId,
        statsDate: date,
        leadsPulled: updates.leadsPulled || 0,
        callsMade: updates.callsMade || 0,
        callsAnswered: updates.callsAnswered || 0,
        callsNoAnswer: updates.callsNoAnswer || 0,
        bookingsCreated: updates.bookingsCreated || 0,
        willVisitOffice: updates.willVisitOffice || 0,
        callLater: updates.callLater || 0,
        notInterested: updates.notInterested || 0,
        totalRevenue: updates.totalRevenue || 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
  } catch (error) {
    console.error('Error updating daily stats:', error);
    // Don't throw here to avoid rolling back the main transaction if stats fail
    // But we log it clearly
  }
}

// ============================================
// Pool Management - سحب العملاء
// ============================================

/**
 * Get available leads in the pool
 * عرض العملاء المتاحين للسحب
 */
router.get('/pool', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user || !req.user.id) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    console.log('📥 GET /api/sales/pool - Request received');
    console.log('User:', req.user?.id, 'Role:', req.user?.roleId);
    
    // Ensure tables exist first
    try {
      const { ensureSalesTables } = await import('../db/ensure-sales-tables.js');
      ensureSalesTables();
    } catch (ensureError: any) {
      console.error('⚠️ Error ensuring sales tables:', ensureError);
      // Continue anyway - tables might already exist
    }

    const { source } = req.query;

    // Check if leads table exists
    try {
      const testQuery = await db.select().from(leads).limit(1).all();
      console.log('✅ Leads table exists and is accessible');
    } catch (tableError: any) {
      console.error('❌ Leads table error:', tableError);
      throw new Error(`Leads table error: ${tableError.message}`);
    }

    const conditions = [
      eq(leads.status, 'new'), // Only new leads are in the pool
    ];

    if (source && source !== 'all') {
      conditions.push(eq(leads.source, source as string));
    }

    // Get pool leads - only those NOT already assigned (prevent duplicates)
    // Use subquery to find leads without active assignments
    let assignedLeadIds: number[] = [];
    try {
      const assignedResults = await db.select({ leadId: leadAssignments.leadId })
        .from(leadAssignments)
        .where(eq(leadAssignments.status, 'active'))
        .all();
      assignedLeadIds = assignedResults
        .map(a => a.leadId)
        .filter((id): id is number => typeof id === 'number' && !isNaN(id));
      console.log(`  📊 Found ${assignedLeadIds.length} assigned leads to exclude`);
    } catch (assignError: any) {
      console.warn('⚠️ Could not check assigned leads, assuming none:', assignError.message);
      assignedLeadIds = [];
    }
    
    // Add condition to exclude assigned leads
    if (assignedLeadIds.length > 0) {
      // Use SQL template to exclude assigned lead IDs (same pattern as bookings.ts)
      conditions.push(sql`${leads.id} NOT IN (${sql.join(assignedLeadIds.map(id => sql`${id}`), sql`, `)})`);
    }
    
    const poolLeads = await db.select()
      .from(leads)
      .where(and(...conditions))
      .orderBy(desc(leads.createdAt))
      .all();

    console.log(`✅ Found ${poolLeads.length} leads in pool (excluding already assigned)`);

    res.json({
      success: true,
      data: poolLeads,
    });
  } catch (error: any) {
    console.error('❌ Get pool leads error:', error);
    console.error('Error details:', {
      message: error.message,
      stack: error.stack,
      name: error.name,
      code: error.code,
    });
    res.status(500).json({ 
      error: 'Failed to get pool leads', 
      details: error.message || 'Unknown error',
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

/**
 * Pull a lead from the pool
 * سحب عميل من القائمة العامة
 */
router.post('/pool/:leadId/pull', authenticate, authorize('customers', 'create'), async (req: AuthRequest, res: Response): Promise<void> => {
  const { leadId } = req.params;
  const salesUserId = req.user!.id;

  console.log(`🎯 Pull Lead Request - Lead ID: ${leadId}, User ID: ${salesUserId}`);

  try {
    // Ensure tables exist first
    const { ensureSalesTables } = await import('../db/ensure-sales-tables.js');
    ensureSalesTables();
    // Execute sequentially without transaction wrapper to avoid async issues with better-sqlite3
    
    // Step 1: Check if lead exists and is available
    console.log(`  Step 1: Checking lead ${leadId}...`);
    const lead = await db.select().from(leads).where(eq(leads.id, Number(leadId))).get();

    if (!lead) {
      console.error(`  ❌ Lead ${leadId} not found`);
      res.status(404).json({ error: 'العميل غير موجود' });
      return;
    }
    console.log(`  ✅ Lead found: ${lead.name}`);

    // Step 2: Check if already assigned
    console.log(`  Step 2: Checking existing assignments...`);
    const existingAssignment = await db.select()
      .from(leadAssignments)
      .where(and(
        eq(leadAssignments.leadId, Number(leadId)),
        eq(leadAssignments.status, 'active')
      ))
      .get();

    if (existingAssignment) {
      console.error(`  ❌ Lead ${leadId} already assigned`);
      res.status(400).json({ error: 'العميل مسحوب بالفعل لموظف آخر' });
      return;
    }
    console.log(`  ✅ Lead available`);

    // Step 3: Create assignment
    console.log(`  Step 3: Creating assignment...`);
    const assignmentData: any = {
      leadId: Number(leadId),
      salesUserId,
      assignedTo: salesUserId, // Maps to assigned_to column (required by database)
      assignedBy: salesUserId, // Who performed the pull
      assignedAt: new Date().toISOString(),
      status: 'active',
      callStatus: 'new',
      createdAt: new Date().toISOString(),
    };
    
    // Ensure assigned_to is always set (required by database schema)
    if (!assignmentData.assignedTo || assignmentData.assignedTo === null || assignmentData.assignedTo === undefined) {
      assignmentData.assignedTo = salesUserId;
      console.log(`  ⚠️ assignedTo was missing, set to ${salesUserId}`);
    }
    
    console.log(`  📝 Assignment data prepared:`, {
      leadId: assignmentData.leadId,
      salesUserId: assignmentData.salesUserId,
      assignedTo: assignmentData.assignedTo,
      assignedBy: assignmentData.assignedBy,
      status: assignmentData.status,
    });

    const result = await db.insert(leadAssignments).values(assignmentData).returning().get();
    console.log(`  ✅ Assignment created with ID: ${result.id}`);

    // Step 4: Update lead status
    console.log(`  Step 4: Updating lead status...`);
    await db.update(leads)
      .set({
        status: 'assigned',
        assignedTo: salesUserId,
        assignedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
      .where(eq(leads.id, Number(leadId)))
      .run();
    console.log(`  ✅ Lead status updated`);

    // Step 5: Log activity
    console.log(`  Step 5: Logging activity...`);
    try {
      // Ensure lead_activities table exists
      const { ensureLeadActivitiesTable } = await import('../db/ensure-lead-activities-table.js');
      ensureLeadActivitiesTable();
      
      await db.insert(leadActivities).values({
        leadId: Number(leadId),
        userId: salesUserId,
        type: 'assignment',
        title: 'سحب عميل',
        description: 'تم سحب العميل من القائمة العامة',
        createdAt: new Date().toISOString(),
      }).run();
      console.log(`  ✅ Activity logged`);
    } catch (activityError: any) {
      console.warn(`  ⚠️ Could not log activity:`, activityError.message);
      // Continue anyway - activity logging is not critical
    }

    // Step 6: Update stats
    console.log(`  Step 6: Updating stats...`);
    const today = dayjs().format('YYYY-MM-DD');
    await updateDailyStats(db, salesUserId, today, { leadsPulled: 1 });
    console.log(`  ✅ Stats updated`);

    console.log(`✅ Pull completed successfully`);
    
    res.json({
      success: true,
      message: 'Lead pulled successfully',
      data: result,
    });

  } catch (error: any) {
    console.error('❌ Pull lead error:', error);
    res.status(500).json({ error: 'Failed to pull lead', details: error.message });
  }
});

// ============================================
// My Leads - عملاء Sales المسحوبين
// ============================================

/**
 * Get my pulled leads (for sales user)
 * العملاء اللي سحبتهم
 */
router.get('/my-leads', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Ensure tables exist first
    const { ensureSalesTables } = await import('../db/ensure-sales-tables.js');
    ensureSalesTables();

    const salesUserId = req.user!.id;
    const { status: filterStatus, callOutcome } = req.query;

    const conditions = [
      eq(leadAssignments.salesUserId, salesUserId),
    ];

    // Handle status filter
    if (filterStatus && filterStatus !== 'all') {
      conditions.push(eq(leadAssignments.status, filterStatus as string));
    } else if (!filterStatus) {
      // If no status provided, show ALL assignments (active and completed) by default
      // This fixes the issue of disappearing leads after they are completed
      // conditions.push(eq(leadAssignments.status, 'active')); // REMOVED to show history
    }

    if (callOutcome && callOutcome !== 'all') {
      conditions.push(eq(leadAssignments.callOutcome, callOutcome as string));
    }

    let myLeads;
    try {
      myLeads = await db.select({
        assignment: leadAssignments,
        lead: leads,
        booking: bookings,
      })
        .from(leadAssignments)
        .leftJoin(leads, eq(leadAssignments.leadId, leads.id))
        .leftJoin(bookings, eq(leadAssignments.bookingId, bookings.id))
        .where(and(...conditions))
        .orderBy(desc(leadAssignments.assignedAt))
        .all();
    } catch (queryError: any) {
      console.error('❌ Error querying my leads:', queryError);
      // If error is about customer_id, ensure the column exists
      if (queryError.message && queryError.message.includes('customer_id')) {
        console.log('⚠️ customer_id column missing, ensuring it exists...');
        const { ensureSalesTables } = await import('../db/ensure-sales-tables.js');
        ensureSalesTables();
        // Retry the query
        myLeads = await db.select({
          assignment: leadAssignments,
          lead: leads,
          booking: bookings,
        })
          .from(leadAssignments)
          .leftJoin(leads, eq(leadAssignments.leadId, leads.id))
          .leftJoin(bookings, eq(leadAssignments.bookingId, bookings.id))
          .where(and(...conditions))
          .orderBy(desc(leadAssignments.assignedAt))
          .all();
      } else {
        throw new Error(`Query error: ${queryError.message}`);
      }
    }

    console.log(`📋 My Leads for user ${salesUserId}:`, {
      count: myLeads.length,
      sample: myLeads[0],
    });

    res.json({
      success: true,
      data: myLeads,
    });
  } catch (error: any) {
    console.error('❌ Get my leads error:', error);
    console.error('Error details:', {
      message: error.message,
      stack: error.stack,
      name: error.name,
      code: error.code,
    });
    console.error('Error details:', error.message, error.stack);
    res.status(500).json({ 
      error: 'Failed to get my leads', 
      details: error.message || 'Unknown error',
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

/**
 * Update call status and outcome
 * تحديث حالة المكالمة والنتيجة
 */
router.put('/my-leads/:assignmentId/call', authenticate, authorize('customers', 'update'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { assignmentId } = req.params;
    const { callOutcome, callNotes, nextActionDate, nextActionTime, bookingId, callDuration } = req.body;
    const salesUserId = req.user!.id;

    // Execute sequentially without transaction wrapper to avoid async issues with better-sqlite3
    // 1. Verify ownership and get current state
    // Allow Admin/Manager to update ANY assignment
    const userRole = await db.select().from(roles).where(eq(roles.id, req.user!.roleId)).get();
    const isAdminOrManager = userRole?.name === 'Admin' || userRole?.name === 'Manager' || req.user!.roleId === 1 || req.user!.roleId === 2;

    // If Admin/Manager, find assignment by ID only. If User, must match salesUserId
    const assignment = await db.select()
      .from(leadAssignments)
      .where(isAdminOrManager 
        ? eq(leadAssignments.id, Number(assignmentId))
        : and(
            eq(leadAssignments.id, Number(assignmentId)),
            eq(leadAssignments.salesUserId, salesUserId)
          )
      )
      .get();

    if (!assignment) {
      res.status(404).json({ error: 'المهمة غير موجودة أو ليست خاصة بك' });
      return;
    }

    // 2. Prepare update data
    const updateData: any = {
      callStatus: 'called',
      callOutcome,
      callDate: new Date().toISOString(),
      callNotes,
      updatedAt: new Date().toISOString(),
    };

    // If booked -> Complete
    if (callOutcome === 'booked' && bookingId) {
      updateData.bookingId = bookingId;
      updateData.bookedAt = new Date().toISOString();
      updateData.status = 'completed';
      updateData.completedAt = new Date().toISOString();
    }

    // If will call later or visit office -> Keep Active
    if ((callOutcome === 'call_later' || callOutcome === 'will_visit_office') && nextActionDate) {
      updateData.status = 'active';
      updateData.nextActionDate = nextActionDate;
      updateData.nextActionTime = nextActionTime;
      updateData.nextActionType = callOutcome === 'will_visit_office' ? 'visit' : 'call';
    }

    // If not interested or wrong number -> Complete & Mark Lead Lost
    if (callOutcome === 'not_interested' || callOutcome === 'wrong_number') {
      updateData.status = 'completed';
      updateData.completedAt = new Date().toISOString();

      // Update lead status
      await db.update(leads)
        .set({
          status: 'lost',
          lostReason: callOutcome === 'not_interested' ? 'غير مهتم' : 'رقم خاطئ',
          lostAt: new Date().toISOString(),
          lostBy: salesUserId,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(leads.id, assignment.leadId))
        .run();
    }

    // If no answer -> Keep Active
    if (callOutcome === 'no_answer') {
      updateData.status = 'active';
    }

    // 3. Update assignment
    await db.update(leadAssignments)
      .set(updateData)
      .where(eq(leadAssignments.id, Number(assignmentId)))
      .run();

    // 4. Log activity
    try {
      // Ensure lead_activities table exists
      const { ensureLeadActivitiesTable } = await import('../db/ensure-lead-activities-table.js');
      ensureLeadActivitiesTable();
      
      await db.insert(leadActivities).values({
        leadId: assignment.leadId,
        userId: salesUserId,
        type: 'call',
        title: 'تسجيل مكالمة',
        description: `تم تسجيل مكالمة بنتيجة: ${callOutcome} - ${callNotes || ''}`,
        callOutcome,
        callDuration: callDuration ? Number(callDuration) : null,
        createdAt: new Date().toISOString(),
      }).run();
    } catch (activityError: any) {
      console.warn(`⚠️ Could not log activity:`, activityError.message);
      // Continue anyway - activity logging is not critical
    }

    // 5. Update daily stats
    const today = dayjs().format('YYYY-MM-DD');
    const statsUpdate: any = {
      callsMade: 1,
    };

    if (callOutcome === 'booked') {
      statsUpdate.callsAnswered = 1;
      statsUpdate.bookingsCreated = 1;
    } else if (callOutcome === 'will_visit_office') {
      statsUpdate.callsAnswered = 1;
      statsUpdate.willVisitOffice = 1;
    } else if (callOutcome === 'call_later') {
      statsUpdate.callsAnswered = 1;
      statsUpdate.callLater = 1;
    } else if (callOutcome === 'no_answer') {
      statsUpdate.callsNoAnswer = 1;
    } else if (callOutcome === 'not_interested') {
      statsUpdate.callsAnswered = 1;
      statsUpdate.notInterested = 1;
    }

    // Execute stats update safely
    await updateDailyStats(db, salesUserId, today, statsUpdate);

    res.json({
      success: true,
      message: 'تم تحديث حالة المكالمة بنجاح',
    });
  } catch (error: any) {
    console.error('Update call status error:', error);
    if (error.message === 'Assignment not found or not yours') {
      res.status(404).json({ error: 'المهمة غير موجودة أو ليست خاصة بك' });
    } else {
      res.status(500).json({ error: 'فشل تحديث حالة المكالمة' });
    }
  }
});

// ============================================
// Statistics - الإحصائيات
// ============================================

/**
 * Get my stats (for sales user)
 * إحصائياتي
 */
router.get('/my-stats', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Ensure tables exist first
    const { ensureSalesTables } = await import('../db/ensure-sales-tables.js');
    ensureSalesTables();

    const salesUserId = req.user!.id;
    const { from, to } = req.query;

    const today = dayjs().format('YYYY-MM-DD');
    const dateFrom = (from as string) || today;
    const dateTo = (to as string) || today;

    // Get daily stats
    const dailyStats = await db.select()
      .from(salesDailyStats)
      .where(and(
        eq(salesDailyStats.salesUserId, salesUserId),
        gte(salesDailyStats.statsDate, dateFrom),
        lte(salesDailyStats.statsDate, dateTo)
      ))
      .all();

    // Calculate totals
    const totals = dailyStats.reduce((acc, stat) => ({
      leadsPulled: acc.leadsPulled + stat.leadsPulled,
      callsMade: acc.callsMade + stat.callsMade,
      callsAnswered: acc.callsAnswered + stat.callsAnswered,
      callsNoAnswer: acc.callsNoAnswer + stat.callsNoAnswer,
      bookingsCreated: acc.bookingsCreated + stat.bookingsCreated,
      willVisitOffice: acc.willVisitOffice + stat.willVisitOffice,
      callLater: acc.callLater + stat.callLater,
      notInterested: acc.notInterested + stat.notInterested,
      totalRevenue: acc.totalRevenue + stat.totalRevenue,
    }), {
      leadsPulled: 0,
      callsMade: 0,
      callsAnswered: 0,
      callsNoAnswer: 0,
      bookingsCreated: 0,
      willVisitOffice: 0,
      callLater: 0,
      notInterested: 0,
      totalRevenue: 0,
    });

    // Get current active leads count
    const activeLeadsCount = await db.select({ count: sql<number>`count(*)` })
      .from(leadAssignments)
      .where(and(
        eq(leadAssignments.salesUserId, salesUserId),
        eq(leadAssignments.status, 'active')
      ))
      .get();

    res.json({
      success: true,
      data: {
        totals,
        dailyStats,
        activeLeadsCount: activeLeadsCount?.count || 0,
      },
    });
  } catch (error: any) {
    console.error('Get my stats error:', error);
    console.error('Error details:', error.message, error.stack);
    res.status(500).json({ error: 'Failed to get stats', details: error.message });
  }
});

/**
 * Get all sales users stats (Admin only)
 * إحصائيات جميع موظفي المبيعات - للأدمن فقط
 * Optimized Query Version
 */
router.get('/admin/stats', authenticate, authorize('customers', 'read'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Ensure tables exist first
    const { ensureSalesTables } = await import('../db/ensure-sales-tables.js');
    ensureSalesTables();

    const { from, to } = req.query;

    const today = dayjs().format('YYYY-MM-DD');
    const dateFrom = (from as string) || today;
    const dateTo = (to as string) || today;

    // Optimized Query: Join users with stats and aggregate in DB
    const usersStats = await db.select({
      userId: users.id,
      userName: users.name,
      userCode: users.code,
      leadsPulled: sql<number>`sum(${salesDailyStats.leadsPulled})`,
      callsMade: sql<number>`sum(${salesDailyStats.callsMade})`,
      callsAnswered: sql<number>`sum(${salesDailyStats.callsAnswered})`,
      callsNoAnswer: sql<number>`sum(${salesDailyStats.callsNoAnswer})`,
      bookingsCreated: sql<number>`sum(${salesDailyStats.bookingsCreated})`,
      willVisitOffice: sql<number>`sum(${salesDailyStats.willVisitOffice})`,
      callLater: sql<number>`sum(${salesDailyStats.callLater})`,
      notInterested: sql<number>`sum(${salesDailyStats.notInterested})`,
      totalRevenue: sql<number>`sum(${salesDailyStats.totalRevenue})`,
    })
    .from(users)
    .leftJoin(salesDailyStats, and(
      eq(users.id, salesDailyStats.salesUserId),
      gte(salesDailyStats.statsDate, dateFrom),
      lte(salesDailyStats.statsDate, dateTo)
    ))
    .where(eq(users.isActive, true))
    .groupBy(users.id)
    .orderBy(desc(sql`sum(${salesDailyStats.bookingsCreated})`))
    .all();

    // Get Active AND Total Leads Counts for all users
    const leadsCounts = await db.select({
      userId: leadAssignments.salesUserId,
      activeCount: sql<number>`sum(case when ${leadAssignments.status} = 'active' then 1 else 0 end)`,
      totalCount: sql<number>`count(*)`
    })
    .from(leadAssignments)
    .groupBy(leadAssignments.salesUserId)
    .all();

    // Map counts to a dictionary for O(1) lookup
    const activeLeadsMap = new Map(leadsCounts.map(i => [i.userId, Number(i.activeCount) || 0]));
    const totalLeadsMap = new Map(leadsCounts.map(i => [i.userId, Number(i.totalCount) || 0]));

    // Format response
    const formattedData = usersStats.map(stat => {
      const hasActivity = 
        (stat.callsMade || 0) > 0 || 
        (stat.bookingsCreated || 0) > 0 || 
        (totalLeadsMap.get(stat.userId) || 0) > 0;
      
      return {
        user: {
          id: stat.userId,
          name: stat.userName,
          code: stat.userCode,
        },
        stats: {
          leadsPulled: Number(stat.leadsPulled) || 0,
          callsMade: Number(stat.callsMade) || 0,
          callsAnswered: Number(stat.callsAnswered) || 0,
          callsNoAnswer: Number(stat.callsNoAnswer) || 0,
          bookingsCreated: Number(stat.bookingsCreated) || 0,
          willVisitOffice: Number(stat.willVisitOffice) || 0,
          callLater: Number(stat.callLater) || 0,
          notInterested: Number(stat.notInterested) || 0,
          totalRevenue: Number(stat.totalRevenue) || 0,
        },
        activeLeads: activeLeadsMap.get(stat.userId) || 0,
        totalLeads: totalLeadsMap.get(stat.userId) || 0,
        hasActivity
      };
    });

    // Filter out completely inactive system users (like developers/admins who don't do sales)
    // ONLY if they have 0 active leads AND 0 calls.
    const relevantUsers = formattedData.filter(u => u.hasActivity || u.user.name !== 'Admin');

    res.json({
      success: true,
      data: relevantUsers,
    });

  } catch (error: any) {
    console.error('Get admin stats error:', error);
    console.error('Error details:', error.message, error.stack);
    res.status(500).json({ error: 'Failed to get admin stats', details: error.message });
  }
});

/**
 * Get all assignments (Admin only) - for detailed view
 * جميع المكالمات التفصيلية للأدمن
 */
router.get('/admin/all-assignments', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Ensure tables exist first
    const { ensureSalesTables } = await import('../db/ensure-sales-tables.js');
    ensureSalesTables();

    const { userId, callOutcome, status } = req.query;

    const conditions = [];

    if (userId && userId !== 'all') {
      conditions.push(eq(leadAssignments.salesUserId, Number(userId)));
    }

    if (callOutcome && callOutcome !== 'all') {
      conditions.push(eq(leadAssignments.callOutcome, callOutcome as string));
    }

    if (status && status !== 'all') {
      conditions.push(eq(leadAssignments.status, status as string));
    }

    let assignments;
    try {
      assignments = await db.select({
        assignment: leadAssignments,
        lead: leads,
        booking: bookings,
        salesUser: {
          id: users.id,
          name: users.name,
          code: users.code,
        },
      })
        .from(leadAssignments)
        .leftJoin(leads, eq(leadAssignments.leadId, leads.id))
        .leftJoin(bookings, eq(leadAssignments.bookingId, bookings.id))
        .leftJoin(users, eq(leadAssignments.salesUserId, users.id))
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(leadAssignments.assignedAt))
        .all();
    } catch (queryError: any) {
      console.error('❌ Error querying all assignments:', queryError);
      // If error is about customer_id, ensure the column exists
      if (queryError.message && queryError.message.includes('customer_id')) {
        console.log('⚠️ customer_id column missing, ensuring it exists...');
        const { ensureSalesTables } = await import('../db/ensure-sales-tables.js');
        ensureSalesTables();
        // Retry the query
        assignments = await db.select({
          assignment: leadAssignments,
          lead: leads,
          booking: bookings,
          salesUser: {
            id: users.id,
            name: users.name,
            code: users.code,
          },
        })
          .from(leadAssignments)
          .leftJoin(leads, eq(leadAssignments.leadId, leads.id))
          .leftJoin(bookings, eq(leadAssignments.bookingId, bookings.id))
          .leftJoin(users, eq(leadAssignments.salesUserId, users.id))
          .where(conditions.length > 0 ? and(...conditions) : undefined)
          .orderBy(desc(leadAssignments.assignedAt))
          .all();
      } else {
        throw new Error(`Query error: ${queryError.message}`);
      }
    }

    // Transform data
    const formattedAssignments = assignments.map(item => ({
      ...item.assignment,
      lead: item.lead,
      booking: item.booking,
      salesUser: item.salesUser,
    }));

    res.json({
      success: true,
      data: formattedAssignments,
    });
  } catch (error: any) {
    console.error('Get all assignments error:', error);
    console.error('Error details:', error.message, error.stack);
    res.status(500).json({ error: 'Failed to get assignments', details: error.message });
  }
});

/**
 * Get pool stats (available leads count)
 * إحصائيات العملاء المتاحين للسحب
 */
router.get('/pool/stats', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user || !req.user.id) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    // Ensure tables exist first
    try {
      const { ensureSalesTables } = await import('../db/ensure-sales-tables.js');
      ensureSalesTables();
    } catch (ensureError: any) {
      console.error('⚠️ Error ensuring sales tables:', ensureError);
      // Continue anyway - tables might already exist
    }

    // Get all new leads
    let newLeads;
    try {
      newLeads = await db.select({ count: sql<number>`count(*)` })
        .from(leads)
        .where(eq(leads.status, 'new'))
        .get();
    } catch (leadsError: any) {
      console.error('❌ Error querying leads table:', leadsError);
      throw new Error(`Leads table error: ${leadsError.message}`);
    }

    // Get assigned leads
    let assignedLeads;
    try {
      assignedLeads = await db.select({ count: sql<number>`count(*)` })
        .from(leadAssignments)
        .where(eq(leadAssignments.status, 'active'))
        .get();
    } catch (assignmentsError: any) {
      console.error('❌ Error querying leadAssignments table:', assignmentsError);
      // If table doesn't exist, default to 0
      assignedLeads = { count: 0 };
    }

    // Pool leads are those with status 'new'
    const available = newLeads?.count || 0;

    // Get by source
    let bySource: Array<{ source: string | null; count: number }> = [];
    try {
      bySource = await db.select({
        source: leads.source,
        count: sql<number>`count(*)`,
      })
        .from(leads)
        .where(eq(leads.status, 'new'))
        .groupBy(leads.source)
        .all();
    } catch (sourceError: any) {
      console.error('❌ Error querying leads by source:', sourceError);
      bySource = [];
    }

    res.json({
      success: true,
      data: {
        total: available,
        assigned: assignedLeads?.count || 0,
        available: available,
        bySource,
      },
    });
  } catch (error: any) {
    console.error('Get pool stats error:', error);
    console.error('Error details:', error.message, error.stack);
    res.status(500).json({ error: 'Failed to get pool stats', details: error.message });
  }
});

export default router;
