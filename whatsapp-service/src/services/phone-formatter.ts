/**
 * Format phone number to WhatsApp format
 * Assumes Egyptian numbers (country code: 20)
 */
export function formatPhoneNumber(phone: string): string {
  // Remove all non-numeric characters
  let cleaned = phone.replace(/\D/g, '');

  // If starts with 0, replace with country code (20 for Egypt)
  if (cleaned.startsWith('0')) {
    cleaned = '20' + cleaned.substring(1);
  }

  // If doesn't start with country code, add it
  if (!cleaned.startsWith('20')) {
    cleaned = '20' + cleaned;
  }

  return cleaned;
}

/**
 * Validate Egyptian phone number
 */
export function isValidEgyptianPhone(phone: string): boolean {
  const cleaned = phone.replace(/\D/g, '');

  // Egyptian mobile numbers: 01XXXXXXXXX (11 digits)
  if (cleaned.startsWith('01') && cleaned.length === 11) {
    return true;
  }

  // With country code: 201XXXXXXXXX (12 digits)
  if (cleaned.startsWith('201') && cleaned.length === 12) {
    return true;
  }

  return false;
}

/**
 * Format for display
 */
export function formatForDisplay(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');

  if (cleaned.startsWith('20')) {
    // +20 1XX XXX XXXX
    const local = cleaned.substring(2);
    return `+20 ${local.substring(0, 3)} ${local.substring(3, 6)} ${local.substring(6)}`;
  }

  if (cleaned.startsWith('01')) {
    // 01XX XXX XXXX
    return `${cleaned.substring(0, 4)} ${cleaned.substring(4, 7)} ${cleaned.substring(7)}`;
  }

  return phone;
}

