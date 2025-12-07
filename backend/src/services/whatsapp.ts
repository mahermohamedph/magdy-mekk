import { db } from '../db/index.js';
import { whatsappSession, whatsappMessages, NewWhatsAppMessage } from '../db/schema/index.js';
import { eq, desc } from 'drizzle-orm';

/**
 * WhatsApp Service
 * Uses WhatsApp Click to Chat API (wa.me)
 * Simple, reliable, no complex dependencies
 */

export class WhatsAppService {
  /**
   * Format phone number for WhatsApp
   */
  static formatPhone(phone: string | undefined | null): string {
    // Handle empty/null/undefined phone
    if (!phone || typeof phone !== 'string') {
      console.warn('Invalid phone number provided:', phone);
      return '';
    }

    // Remove all non-numeric characters
    let cleaned = phone.replace(/\D/g, '');
    
    // Egyptian numbers: add country code if needed
    if (cleaned.startsWith('0')) {
      cleaned = '20' + cleaned.substring(1);
    } else if (!cleaned.startsWith('20')) {
      cleaned = '20' + cleaned;
    }
    
    return cleaned;
  }

  /**
   * Create WhatsApp link for sending message
   */
  static createWhatsAppLink(phone: string | undefined | null, message: string): string {
    const formattedPhone = this.formatPhone(phone);
    
    // If phone is invalid, return empty string
    if (!formattedPhone) {
      console.error('Cannot create WhatsApp link: invalid phone number');
      return '';
    }
    
    const encodedMessage = encodeURIComponent(message);
    return `https://wa.me/${formattedPhone}?text=${encodedMessage}`;
  }

  /**
   * Log message to database
   */
  static async logMessage(data: {
    to: string;
    message: string;
    type?: string;
    status?: string;
    relatedType?: string;
    relatedId?: number;
  }): Promise<number> {
    const [result] = await db.insert(whatsappMessages).values({
      recipient: this.formatPhone(data.to), // Changed to 'recipient'
      message: data.message,
      type: data.type || 'text',
      status: data.status || 'pending',
      relatedType: data.relatedType,
      relatedId: data.relatedId,
    }).returning({ id: whatsappMessages.id });

    return result.id;
  }

  /**
   * Update message status
   */
  static async updateMessageStatus(
    id: number,
    status: 'sent' | 'delivered' | 'failed',
    error?: string
  ): Promise<void> {
    const updates: any = {
      status,
      error,
    };

    if (status === 'sent') {
      updates.sentAt = new Date().toISOString();
    } else if (status === 'delivered') {
      updates.deliveredAt = new Date().toISOString();
    }

    await db.update(whatsappMessages)
      .set(updates)
      .where(eq(whatsappMessages.id, id));
  }

  /**
   * Get session status
   */
  static async getSessionStatus() {
    const session = await db.query.whatsappSession.findFirst({
      orderBy: [desc(whatsappSession.id)],
    });

    return {
      isConnected: session?.isConnected || false,
      phoneNumber: session?.phoneNumber || null,
      connectedAt: session?.connectedAt || null,
      lastActivity: session?.lastActivity || null,
    };
  }

  /**
   * Get message history
   */
  static async getMessageHistory(filters?: {
    relatedType?: string;
    relatedId?: number;
    status?: string;
    limit?: number;
  }) {
    let query = db.select().from(whatsappMessages);

    // Apply filters
    // ... (implement filtering logic)

    const messages = await query.limit(filters?.limit || 50);
    return messages;
  }

  /**
   * Generate booking receipt message
   */
  static generateBookingMessage(booking: any): string {
    return `مرحبا ${booking.customerName}!

تم تأكيد حجزك رقم: *${booking.bookingCode}*

التفاصيل:
- التاريخ: ${booking.tripDate || 'غير محدد'}
- الوجهة: ${booking.location || 'غير محدد'}
- الفندق: ${booking.hotelName || 'غير محدد'}
- الليالي: ${booking.nights || 0}
- عدد الأفراد: ${booking.adultsCount || 0} بالغ، ${booking.childrenCount || 0} طفل

المبالغ:
- الإجمالي: ${booking.totalPrice || 0} جنيه
- المدفوع: ${booking.paidAmount || 0} جنيه
- المتبقي: ${booking.remainingAmount || 0} جنيه

شكرا لثقتكم!
${booking.companyPhone ? `للاستفسار: ${booking.companyPhone}` : ''}`;
  }

  /**
   * Generate payment confirmation message
   */
  static generatePaymentMessage(payment: any): string {
    return `شكرا ${payment.customerName}!

تم استلام دفعة بقيمة *${payment.amount} جنيه*

للحجز: ${payment.bookingCode}
المتبقي: ${payment.remaining} جنيه

نشكرك على ثقتك!`;
  }

  /**
   * Generate follow-up message
   */
  static generateFollowUpMessage(lead: any): string {
    return `مرحبا ${lead.name}!

نود المتابعة معك بخصوص ${lead.subject || 'استفسارك السابق'}

نحن هنا لخدمتك!
${lead.companyPhone ? `للاستفسار: ${lead.companyPhone}` : ''}

شكرا!`;
  }

  /**
   * Generate trip reminder message
   */
  static generateTripReminderMessage(booking: any): string {
    return `تذكير هام!

عزيزي/ة ${booking.customerName},

موعد رحلتك قريب!
- التاريخ: ${booking.tripDate || 'غير محدد'}
- الوقت: ${booking.tripTime || '8:00 صباحا'}
- نقطة التجمع: ${booking.meetingPoint || 'سيتم الإبلاغ'}

يرجى التواجد قبل الموعد بـ 15 دقيقة.

رحلة سعيدة!`;
  }

  /**
   * Send booking receipt
   */
  static async sendBookingReceipt(booking: any): Promise<{ messageId: number; link: string }> {
    const message = this.generateBookingMessage(booking);
    const messageId = await this.logMessage({
      to: booking.customerPhone,
      message,
      type: 'text',
      relatedType: 'booking',
      relatedId: booking.id,
    });

    const link = this.createWhatsAppLink(booking.customerPhone, message);

    return { messageId, link };
  }

  /**
   * Send payment confirmation
   */
  static async sendPaymentConfirmation(payment: any): Promise<{ messageId: number; link: string }> {
    const message = this.generatePaymentMessage(payment);
    const messageId = await this.logMessage({
      to: payment.customerPhone,
      message,
      type: 'text',
      relatedType: 'payment',
      relatedId: payment.id,
    });

    const link = this.createWhatsAppLink(payment.customerPhone, message);

    return { messageId, link };
  }

  /**
   * Send follow-up message
   */
  static async sendFollowUpMessage(lead: any): Promise<{ messageId: number; link: string }> {
    const message = this.generateFollowUpMessage(lead);
    const messageId = await this.logMessage({
      to: lead.phone,
      message,
      type: 'text',
      relatedType: 'lead',
      relatedId: lead.id,
    });

    const link = this.createWhatsAppLink(lead.phone, message);

    return { messageId, link };
  }

  /**
   * Send trip reminder
   */
  static async sendTripReminder(booking: any): Promise<{ messageId: number; link: string }> {
    const message = this.generateTripReminderMessage(booking);
    const messageId = await this.logMessage({
      to: booking.customerPhone,
      message,
      type: 'text',
      relatedType: 'booking',
      relatedId: booking.id,
    });

    const link = this.createWhatsAppLink(booking.customerPhone, message);

    return { messageId, link };
  }
}

