/**
 * License Management Routes
 */

import { Router, Request, Response } from 'express';
import { HardwareFingerprint } from '../license/hardware.js';
import { LicenseKey } from '../license/license-key.js';
import { LicenseValidator } from '../license/license-validator.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { db } from '../db/index.js';
import { licenseSystem, licenseChecks } from '../db/schema/license.js';
import { desc } from 'drizzle-orm';

const router = Router();

// Secret password for developer-only routes (no JWT required)
const SECRET_DEV_PASSWORD = '100200';

/**
 * Middleware to check developer password from headers
 */
const checkDevPassword = (req: Request, res: Response, next: Function) => {
  const devPassword = req.headers['x-dev-password'];
  
  if (devPassword === SECRET_DEV_PASSWORD) {
    next();
  } else {
    res.status(403).json({
      success: false,
      error: 'كلمة السر السرية غير صحيحة',
    });
  }
};

/**
 * GET /license/status
 * Check current license status (public - no auth required)
 */
router.get('/status', async (req: Request, res: Response): Promise<void> => {
  try {
    let status, hardwareId, hardwareInfo;
    
    try {
      status = await LicenseValidator.checkLicense();
      hardwareId = await HardwareFingerprint.generateHardwareId();
      hardwareInfo = await HardwareFingerprint.getHardwareInfo();
    } catch (licenseError: any) {
      console.error('Error checking license:', licenseError);
      // Return fallback values
      status = {
        isValid: false,
        isActive: false,
        isExpired: false,
        hardwareMatch: false,
        daysRemaining: 0,
        expiresAt: null,
        message: 'خطأ في التحقق من الترخيص',
      };
      hardwareId = 'unknown';
      hardwareInfo = {
        platform: 'unknown',
        hostname: 'unknown',
        cpuModel: 'unknown',
      } as any;
    }

    res.json({
      success: true,
      data: {
        status,
        hardwareId: HardwareFingerprint.formatHardwareId(hardwareId),
        hardwareIdRaw: hardwareId,
        machineInfo: {
          platform: hardwareInfo?.platform || 'unknown',
          hostname: hardwareInfo?.hostname || 'unknown',
          cpuModel: hardwareInfo?.cpuModel || 'unknown',
        },
        developer: {
          name: 'ماهر',
          phone: ['01011206670', '01558806670'],
        },
      },
    });
  } catch (error: any) {
    console.error('Error checking license status:', error);
    // Return a valid response even on error
    res.json({
      success: true,
      data: {
        status: {
          isValid: false,
          isActive: false,
          isExpired: false,
          hardwareMatch: false,
          daysRemaining: 0,
          expiresAt: null,
          message: 'خطأ في التحقق من الترخيص',
        },
        hardwareId: 'unknown',
        hardwareIdRaw: 'unknown',
        machineInfo: {
          platform: 'unknown',
          hostname: 'unknown',
          cpuModel: 'unknown',
        },
        developer: {
          name: 'ماهر',
          phone: ['01011206670', '01558806670'],
        },
      },
    });
  }
});

/**
 * POST /license/activate
 * Activate license with key (public - no auth required)
 */
router.post('/activate', async (req: Request, res: Response): Promise<void> => {
  try {
    const { licenseKey, days } = req.body;

    if (!licenseKey || !days) {
      res.status(400).json({
        success: false,
        error: 'يجب إدخال مفتاح الترخيص وعدد الأيام',
      });
      return;
    }

    const result = await LicenseValidator.activateLicense(licenseKey, parseInt(days));

    if (result.success) {
      res.json({
        success: true,
        message: result.message,
        data: result.license,
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.message,
      });
    }
  } catch (error: any) {
    console.error('Error activating license:', error);
    res.status(500).json({
      success: false,
      error: 'فشل تفعيل الترخيص',
    });
  }
});

/**
 * POST /license/generate
 * Generate new license key (Developer only - with secret password)
 */
router.post('/generate', checkDevPassword, async (req: Request, res: Response): Promise<void> => {
  try {
    const { hardwareId, days } = req.body;

    if (!hardwareId || !days) {
      res.status(400).json({
        success: false,
        error: 'يجب إدخال معرف الجهاز وعدد الأيام',
      });
      return;
    }

    // Generate license key
    const licenseKey = LicenseKey.generateSimple(hardwareId, days);

    res.json({
      success: true,
      data: {
        licenseKey,
        hardwareId,
        days,
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    console.error('Error generating license:', error);
    res.status(500).json({
      success: false,
      error: 'فشل توليد الترخيص',
    });
  }
});

/**
 * GET /license/all
 * Get all licenses (Developer only - with secret password)
 */
router.get('/all', checkDevPassword, async (req: Request, res: Response): Promise<void> => {
  try {

    const licenses = await db.select().from(licenseSystem).orderBy(desc(licenseSystem.createdAt));

    res.json({
      success: true,
      data: licenses,
    });
  } catch (error: any) {
    console.error('Error fetching licenses:', error);
    res.status(500).json({
      success: false,
      error: 'فشل جلب التراخيص',
    });
  }
});

/**
 * GET /license/checks
 * Get license check logs (Developer only - with secret password)
 */
router.get('/checks', checkDevPassword, async (req: Request, res: Response): Promise<void> => {
  try {

    const limit = parseInt(req.query.limit as string) || 100;
    const checks = await db
      .select()
      .from(licenseChecks)
      .orderBy(desc(licenseChecks.createdAt))
      .limit(limit);

    res.json({
      success: true,
      data: checks,
    });
  } catch (error: any) {
    console.error('Error fetching license checks:', error);
    res.status(500).json({
      success: false,
      error: 'فشل جلب السجلات',
    });
  }
});

export default router;

