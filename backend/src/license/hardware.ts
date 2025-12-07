/**
 * Hardware Fingerprint Generator
 * Generates a unique hardware ID based on multiple system identifiers
 */

import machineId from 'node-machine-id';
import si from 'systeminformation';
import crypto from 'crypto';
import os from 'os';

export interface HardwareInfo {
  machineId: string;
  platform: string;
  cpuModel: string;
  cpuCores: number;
  totalMemory: number;
  osVersion: string;
  hostname: string;
  macAddresses: string[];
}

export class HardwareFingerprint {
  /**
   * Get machine ID (persistent across OS reinstalls if possible)
   */
  static async getMachineId(): Promise<string> {
    try {
      // @ts-ignore - machineId is CommonJS module
      const id = await machineId.machineId();
      return id;
    } catch (error) {
      console.error('Error getting machine ID:', error);
      // Fallback: use hostname + platform as machine ID
      const fallbackId = `${os.hostname()}-${os.platform()}-${os.arch()}`;
      return crypto.createHash('sha256').update(fallbackId).digest('hex').substring(0, 32);
    }
  }

  /**
   * Get hardware information
   */
  static async getHardwareInfo(): Promise<HardwareInfo> {
    try {
      const [cpu, mem, osInfo, networkInterfaces] = await Promise.all([
        si.cpu(),
        si.mem(),
        si.osInfo(),
        si.networkInterfaces(),
      ]);

      // Get MAC addresses (filter out virtual/loopback)
      const macAddresses = networkInterfaces
        .filter(iface => !iface.virtual && iface.mac && iface.mac !== '00:00:00:00:00:00')
        .map(iface => iface.mac)
        .filter((mac, index, self) => self.indexOf(mac) === index) // unique
        .sort();

      const machineIdValue = await this.getMachineId();
      
      return {
        machineId: machineIdValue,
        platform: os.platform(),
        cpuModel: cpu.manufacturer + ' ' + cpu.brand,
        cpuCores: cpu.cores,
        totalMemory: mem.total,
        osVersion: osInfo.distro + ' ' + osInfo.release,
        hostname: os.hostname(),
        macAddresses,
      };
    } catch (error) {
      console.error('Error getting hardware info:', error);
      // Fallback to basic info
      const machineIdValue = await this.getMachineId();
      
      return {
        machineId: machineIdValue,
        platform: os.platform(),
        cpuModel: 'unknown',
        cpuCores: os.cpus().length,
        totalMemory: os.totalmem(),
        osVersion: os.release(),
        hostname: os.hostname(),
        macAddresses: [],
      };
    }
  }

  /**
   * Generate Hardware ID (fingerprint hash)
   * This is the unique identifier we use for license binding
   */
  static async generateHardwareId(): Promise<string> {
    const info = await this.getHardwareInfo();
    
    // Combine critical hardware identifiers
    const fingerprint = [
      info.machineId,
      info.platform,
      info.cpuModel,
      info.totalMemory.toString(),
      info.macAddresses.join(','),
    ].join('|');

    // Generate SHA-256 hash
    const hash = crypto.createHash('sha256').update(fingerprint).digest('hex');
    
    // Return first 32 characters (128-bit equivalent)
    return hash.substring(0, 32).toUpperCase();
  }

  /**
   * Format Hardware ID for display (grouped for readability)
   * Example: A1B2-C3D4-E5F6-G7H8
   */
  static formatHardwareId(hardwareId: string): string {
    return hardwareId.match(/.{1,4}/g)?.join('-') || hardwareId;
  }

  /**
   * Verify current hardware matches stored hardware ID
   */
  static async verifyHardware(storedHardwareId: string): Promise<boolean> {
    const currentHardwareId = await this.generateHardwareId();
    return currentHardwareId === storedHardwareId;
  }
}

