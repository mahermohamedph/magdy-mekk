import { Router, Request, Response } from 'express';
import { db } from '../db/index.js';
import { systemAuditLog } from '../db/schema/system-audit.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { eq, and, gte, lte, like, desc, sql } from 'drizzle-orm';

const router = Router();

interface AuthRequest extends Request {
  user?: any;
}

/**
 * GET /audit-logs - Get system audit logs with filters
 */
router.get('/', authenticate, authorize('settings', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      page = '1',
      pageSize = '50',
      action,
      entityType,
      userId,
      fromDate,
      toDate,
      search,
    } = req.query;

    const pageNum = parseInt(page as string);
    const pageSizeNum = parseInt(pageSize as string);
    const offset = (pageNum - 1) * pageSizeNum;

    const conditions = [];

    if (action) {
      conditions.push(eq(systemAuditLog.action, action as string));
    }
    if (entityType) {
      conditions.push(eq(systemAuditLog.entityType, entityType as string));
    }
    if (userId) {
      conditions.push(eq(systemAuditLog.userId, Number(userId)));
    }
    if (fromDate) {
      conditions.push(gte(systemAuditLog.timestamp, fromDate as string));
    }
    if (toDate) {
      conditions.push(lte(systemAuditLog.timestamp, toDate as string));
    }
    if (search) {
      conditions.push(
        sql`(${systemAuditLog.description} LIKE ${`%${search}%`} OR ${systemAuditLog.userName} LIKE ${`%${search}%`})`
      );
    }

    // Get logs
    const query = db.select().from(systemAuditLog);
    if (conditions.length > 0) {
      query.where(and(...conditions));
    }

    const logs = await query
      .orderBy(desc(systemAuditLog.timestamp))
      .limit(pageSizeNum)
      .offset(offset)
      .all();

    // Get total count
    const countQuery = db.select({ count: sql<number>`count(*)` }).from(systemAuditLog);
    if (conditions.length > 0) {
      countQuery.where(and(...conditions));
    }
    const countResult = await countQuery.get();

    // Parse JSON fields
    const parsedLogs = logs.map(log => ({
      ...log,
      details: log.details ? JSON.parse(log.details) : null,
      oldValues: log.oldValues ? JSON.parse(log.oldValues) : null,
      newValues: log.newValues ? JSON.parse(log.newValues) : null,
    }));

    res.json({
      success: true,
      data: parsedLogs,
      pagination: {
        page: pageNum,
        pageSize: pageSizeNum,
        total: countResult?.count || 0,
        totalPages: Math.ceil((countResult?.count || 0) / pageSizeNum),
      },
    });
  } catch (error: any) {
    console.error('Get audit logs error:', error);
    res.status(500).json({ error: 'فشل جلب سجل التعديلات', details: error.message });
  }
});

/**
 * GET /audit-logs/stats - Get audit log statistics
 */
router.get('/stats', authenticate, authorize('settings', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { fromDate, toDate } = req.query;
    const conditions = [];

    if (fromDate) {
      conditions.push(gte(systemAuditLog.timestamp, fromDate as string));
    }
    if (toDate) {
      conditions.push(lte(systemAuditLog.timestamp, toDate as string));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const stats = await db.select({
      totalOperations: sql<number>`count(*)`,
      createCount: sql<number>`sum(case when ${systemAuditLog.action} = 'create' then 1 else 0 end)`,
      updateCount: sql<number>`sum(case when ${systemAuditLog.action} = 'update' then 1 else 0 end)`,
      deleteCount: sql<number>`sum(case when ${systemAuditLog.action} = 'delete' then 1 else 0 end)`,
      errorCount: sql<number>`sum(case when ${systemAuditLog.status} = 'error' then 1 else 0 end)`,
    })
      .from(systemAuditLog)
      .where(whereClause)
      .get();

    // Get top users
    const topUsers = await db.select({
      userId: systemAuditLog.userId,
      userName: systemAuditLog.userName,
      count: sql<number>`count(*)`,
    })
      .from(systemAuditLog)
      .where(whereClause)
      .groupBy(systemAuditLog.userId, systemAuditLog.userName)
      .orderBy(desc(sql`count(*)`))
      .limit(10)
      .all();

    // Get top entity types
    const topEntities = await db.select({
      entityType: systemAuditLog.entityType,
      count: sql<number>`count(*)`,
    })
      .from(systemAuditLog)
      .where(whereClause)
      .groupBy(systemAuditLog.entityType)
      .orderBy(desc(sql`count(*)`))
      .limit(10)
      .all();

    res.json({
      success: true,
      data: {
        ...stats,
        topUsers,
        topEntities,
      },
    });
  } catch (error: any) {
    console.error('Get audit stats error:', error);
    res.status(500).json({ error: 'فشل جلب الإحصائيات', details: error.message });
  }
});

export default router;

