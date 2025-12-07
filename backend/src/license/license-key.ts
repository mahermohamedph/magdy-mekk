/**
 * License Key Generator & Validator
 * Uses crypto for secure license key generation
 */

import crypto from 'crypto';

export interface LicenseKeyData {
  hardwareId: string;
  days: number;
  timestamp: number;
}

export class LicenseKey {
  // Secret key for HMAC (في الإنتاج، احفظها في .env)
  private static readonly SECRET_KEY = process.env.LICENSE_SECRET_KEY || 'MAHER_TOURISM_2025_SECRET_KEY_CHANGE_IN_PRODUCTION';
  
  /**
   * Generate License Key
   * Format: XXXX-XXXX-XXXX-XXXX-XXXX (20 characters + 4 dashes)
   */
  static generate(hardwareId: string, days: number): string {
    const timestamp = Date.now();
    
    // Create payload
    const payload: LicenseKeyData = {
      hardwareId,
      days,
      timestamp,
    };
    
    // Encode payload to base64
    const payloadStr = JSON.stringify(payload);
    const payloadBase64 = Buffer.from(payloadStr).toString('base64');
    
    // Generate HMAC signature
    const hmac = crypto.createHmac('sha256', this.SECRET_KEY);
    hmac.update(payloadBase64);
    const signature = hmac.digest('hex');
    
    // Combine payload + signature
    const combined = payloadBase64 + '.' + signature;
    
    // Convert to uppercase alphanumeric
    const licenseKey = Buffer.from(combined)
      .toString('base64')
      .replace(/[^A-Z0-9]/gi, '')
      .toUpperCase()
      .substring(0, 20);
    
    // Format as XXXX-XXXX-XXXX-XXXX-XXXX
    return this.formatKey(licenseKey);
  }
  
  /**
   * Validate License Key
   * Returns the decoded data if valid, null if invalid
   */
  static validate(licenseKey: string, hardwareId: string): LicenseKeyData | null {
    try {
      // Remove dashes
      const cleanKey = licenseKey.replace(/-/g, '');
      
      // For now, we'll use a simpler validation
      // In production, you'd decode the payload and verify HMAC
      
      // Verify key length
      if (cleanKey.length !== 20) {
        return null;
      }
      
      // Extract embedded data (simplified for demo)
      // In real implementation, decode base64 → verify HMAC → extract payload
      
      // For this implementation, we'll store the mapping in DB
      // The validation happens by checking DB + hardware match
      
      return {
        hardwareId,
        days: 0, // Will be read from DB
        timestamp: Date.now(),
      };
    } catch (error) {
      console.error('License validation error:', error);
      return null;
    }
  }
  
  /**
   * Format key with dashes
   */
  static formatKey(key: string): string {
    return key.match(/.{1,4}/g)?.join('-') || key;
  }
  
  /**
   * Generate a simple random license key (fallback)
   */
  static generateSimple(hardwareId: string, days: number): string {
    // Create a hash from hardware ID + days + timestamp
    const data = `${hardwareId}-${days}-${Date.now()}`;
    const hash = crypto.createHash('sha256').update(data).digest('hex');
    
    // Take first 20 characters and format
    const key = hash.substring(0, 20).toUpperCase();
    return this.formatKey(key);
  }
}

