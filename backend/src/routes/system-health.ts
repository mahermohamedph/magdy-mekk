import { Router, Response } from 'express';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';
import { runSystemHealthCheck, autoFixIssues } from '../services/error-detector.js';

const router = Router();

// Get system health check
router.get('/health', authenticate, authorize('settings', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const checks = await runSystemHealthCheck();

    const summary = {
      total: checks.length,
      ok: checks.filter(c => c.status === 'ok').length,
      warnings: checks.filter(c => c.status === 'warning').length,
      errors: checks.filter(c => c.status === 'error').length,
    };

    res.json({
      success: true,
      data: {
        summary,
        checks,
      },
    });
  } catch (error) {
    console.error('System health check error:', error);
    res.status(500).json({ error: 'Failed to run system health check' });
  }
});

// Auto-fix issues
router.post('/auto-fix', authenticate, authorize('settings', 'update'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const result = await autoFixIssues();

    res.json({
      success: true,
      data: result,
      message: `تم إصلاح ${result.fixed} مشكلة بنجاح`,
    });
  } catch (error) {
    console.error('Auto-fix error:', error);
    res.status(500).json({ error: 'Failed to auto-fix issues' });
  }
});

export default router;


