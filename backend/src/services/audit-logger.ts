import { db } from '../db/index.js';
import { systemAuditLog } from '../db/schema/system-audit.js';

interface AuditLogParams {
  action: string; // create, update, delete, view, login, transfer, etc.
  entityType: string; // booking, customer, flight, payment, etc.
  entityId?: number;
  description: string; // وصف العملية بالعربية
  details?: any; // تفاصيل إضافية
  oldValues?: any;
  newValues?: any;
  userId: number;
  userName: string;
  userRole?: string;
  method?: string;
  endpoint?: string;
  ipAddress?: string;
  userAgent?: string;
  status?: 'success' | 'error' | 'warning';
  errorMessage?: string;
}

/**
 * Log system operation to audit trail
 */
export async function logSystemOperation(params: AuditLogParams): Promise<void> {
  try {
    await db.insert(systemAuditLog).values({
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId || null,
      description: params.description,
      details: params.details ? JSON.stringify(params.details) : null,
      oldValues: params.oldValues ? JSON.stringify(params.oldValues) : null,
      newValues: params.newValues ? JSON.stringify(params.newValues) : null,
      userId: params.userId,
      userName: params.userName,
      userRole: params.userRole || null,
      method: params.method || null,
      endpoint: params.endpoint || null,
      ipAddress: params.ipAddress || null,
      userAgent: params.userAgent || null,
      status: params.status || 'success',
      errorMessage: params.errorMessage || null,
      timestamp: new Date().toISOString(),
    }).run();
  } catch (error: any) {
    // Don't throw - audit logging should never break the main operation
    console.error('Failed to log audit trail:', error.message);
  }
}

/**
 * Helper to create audit log from request
 */
export function createAuditLogFromRequest(
  req: any,
  action: string,
  entityType: string,
  description: string,
  options?: {
    entityId?: number;
    oldValues?: any;
    newValues?: any;
    details?: any;
    status?: 'success' | 'error' | 'warning';
    errorMessage?: string;
  }
): void {
  if (!req.user) return; // Skip if no user
  
  logSystemOperation({
    action,
    entityType,
    entityId: options?.entityId,
    description,
    details: options?.details,
    oldValues: options?.oldValues,
    newValues: options?.newValues,
    userId: req.user.id,
    userName: req.user.name || `User-${req.user.id}`,
    userRole: req.user.role,
    method: req.method,
    endpoint: req.path,
    ipAddress: req.ip || req.headers['x-forwarded-for'] || req.connection?.remoteAddress,
    userAgent: req.headers['user-agent'],
    status: options?.status || 'success',
    errorMessage: options?.errorMessage,
  });
}

