/**
 * License Validator
 * Validates license status, expiry, and hardware binding
 */

import { db } from '../db/index.js';
import { licenseSystem, licenseChecks } from '../db/schema/license.js';
import { HardwareFingerprint } from './hardware.js';
import { eq, and } from 'drizzle-orm';

export interface LicenseStatus {
  isValid: boolean;
  isActive: boolean;
  isExpired: boolean;
  hardwareMatch: boolean;
  daysRemaining: number;
  expiresAt: string | null;
  message: string;
}

export class LicenseValidator {
  /**
   * Check license status
   */
  static async checkLicense(): Promise<LicenseStatus> {
    try {
      // Get current hardware ID
      const currentHardwareId = await HardwareFingerprint.generateHardwareId();

      // Find license for this hardware
      const license = await db
        .select()
        .from(licenseSystem)
        .where(eq(licenseSystem.hardwareId, currentHardwareId))
        .get();

      // Log check
      const checkResult: LicenseStatus = await this.validateLicense(license, currentHardwareId);
      
      await this.logCheck(currentHardwareId, checkResult);

      return checkResult;
    } catch (error) {
      console.error('License check error:', error);
      return {
        isValid: false,
        isActive: false,
        isExpired: false,
        hardwareMatch: false,
        daysRemaining: 0,
        expiresAt: null,
        message: 'خطأ في التحقق من الترخيص',
      };
    }
  }

  /**
   * Validate license record
   */
  private static async validateLicense(
    license: any,
    currentHardwareId: string
  ): Promise<LicenseStatus> {
    // No license found
    if (!license) {
      return {
        isValid: false,
        isActive: false,
        isExpired: false,
        hardwareMatch: false,
        daysRemaining: 0,
        expiresAt: null,
        message: 'لم يتم تفعيل الترخيص',
      };
    }

    // Check if active
    if (!license.isActive) {
      return {
        isValid: false,
        isActive: false,
        isExpired: false,
        hardwareMatch: true,
        daysRemaining: 0,
        expiresAt: license.expiresAt,
        message: 'الترخيص معطل',
      };
    }

    // Check hardware match
    if (license.hardwareId !== currentHardwareId) {
      return {
        isValid: false,
        isActive: false,
        isExpired: false,
        hardwareMatch: false,
        daysRemaining: 0,
        expiresAt: license.expiresAt,
        message: 'الترخيص غير متطابق مع هذا الجهاز',
      };
    }

    // Check expiry
    const now = new Date();
    const expiresAt = new Date(license.expiresAt);
    const isExpired = now > expiresAt;

    if (isExpired) {
      return {
        isValid: false,
        isActive: false,
        isExpired: true,
        hardwareMatch: true,
        daysRemaining: 0,
        expiresAt: license.expiresAt,
        message: 'انتهت صلاحية الترخيص',
      };
    }

    // Calculate days remaining
    const diffTime = expiresAt.getTime() - now.getTime();
    const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    // Update last check
    await db
      .update(licenseSystem)
      .set({ lastCheck: now.toISOString() })
      .where(eq(licenseSystem.id, license.id));

    return {
      isValid: true,
      isActive: true,
      isExpired: false,
      hardwareMatch: true,
      daysRemaining,
      expiresAt: license.expiresAt,
      message: 'الترخيص صالح',
    };
  }

  /**
   * Log license check
   */
  private static async logCheck(hardwareId: string, status: LicenseStatus): Promise<void> {
    try {
      let result = 'valid';
      if (!status.isValid) {
        if (status.isExpired) result = 'expired';
        else if (!status.hardwareMatch) result = 'tampered';
        else result = 'invalid';
      }

      await db.insert(licenseChecks).values({
        hardwareId,
        checkResult: result,
        checkMessage: status.message,
        createdAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error logging license check:', error);
    }
  }

  /**
   * Activate or Renew license
   * - يسمح بالتفعيل الجديد إذا لم يكن الجهاز مفعل
   * - يسمح بالتجديد إذا كان الترخيص منتهي
   * - يرفض التفعيل إذا كان الترخيص لا يزال صالحاً (منع التلاعب)
   */
  static async activateLicense(licenseKey: string, days: number): Promise<{
    success: boolean;
    message: string;
    license?: any;
  }> {
    try {
      // Get hardware info
      const currentHardwareId = await HardwareFingerprint.generateHardwareId();
      const hardwareInfo = await HardwareFingerprint.getHardwareInfo();

      // Check if hardware already has a license
      const existing = await db
        .select()
        .from(licenseSystem)
        .where(eq(licenseSystem.hardwareId, currentHardwareId))
        .get();

      const now = new Date();
      const expiresAt = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

      // Case 1: Hardware has existing license
      if (existing) {
        const existingExpiryDate = new Date(existing.expiresAt);
        const isExpired = now > existingExpiryDate;

        // If license is still valid, prevent reactivation (anti-tampering)
        if (!isExpired) {
          const daysRemaining = Math.ceil((existingExpiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
          return {
            success: false,
            message: `الترخيص الحالي لا يزال صالحاً لمدة ${daysRemaining} يوم. التجديد متاح فقط بعد انتهاء الترخيص.`,
          };
        }

        // License is expired - Allow renewal (UPDATE)
        const [renewedLicense] = await db
          .update(licenseSystem)
          .set({
            licenseKey,
            activatedAt: now.toISOString(),
            expiresAt: expiresAt.toISOString(),
            daysPurchased: days,
            isActive: true,
            machineInfo: JSON.stringify(hardwareInfo),
            lastCheck: now.toISOString(),
            updatedAt: now.toISOString(),
          })
          .where(eq(licenseSystem.id, existing.id))
          .returning();

        return {
          success: true,
          message: `تم تجديد الترخيص بنجاح! ✅ صالح لمدة ${days} يوم من الآن`,
          license: renewedLicense,
        };
      }

      // Case 2: Check if license key already used by another hardware
      const existingKey = await db
        .select()
        .from(licenseSystem)
        .where(eq(licenseSystem.licenseKey, licenseKey))
        .get();

      if (existingKey) {
        return {
          success: false,
          message: 'مفتاح الترخيص مستخدم من قبل على جهاز آخر',
        };
      }

      // Case 3: New activation (INSERT)
      const [license] = await db
        .insert(licenseSystem)
        .values({
          hardwareId: currentHardwareId,
          licenseKey,
          activatedAt: now.toISOString(),
          expiresAt: expiresAt.toISOString(),
          daysPurchased: days,
          isActive: true,
          machineInfo: JSON.stringify(hardwareInfo),
          lastCheck: now.toISOString(),
          createdAt: now.toISOString(),
        })
        .returning();

      return {
        success: true,
        message: `تم تفعيل الترخيص بنجاح! 🎉 صالح لمدة ${days} يوم`,
        license,
      };
    } catch (error: any) {
      console.error('License activation error:', error);
      return {
        success: false,
        message: 'فشل تفعيل الترخيص: ' + error.message,
      };
    }
  }
}

