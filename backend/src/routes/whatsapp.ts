import { Router, Response } from 'express';
import { WhatsAppService } from '../services/whatsapp.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { authorize } from '../middleware/auth.js';
import { db } from '../db/index.js';
import { bookings, customers, leads, payments, settings as settingsTable, hotels } from '../db/schema/index.js';
import { eq } from 'drizzle-orm';

const router = Router();

/**
 * POST /whatsapp/send-booking-receipt/:bookingId
 * Send booking receipt via WhatsApp
 */
router.post(
  '/send-booking-receipt/:bookingId',
  authenticate,
  authorize('bookings', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const bookingId = parseInt(req.params.bookingId);

      // Get booking details
      const booking = await db.select().from(bookings).where(eq(bookings.id, bookingId)).get();

      if (!booking) {
        res.status(404).json({ success: false, error: 'Booking not found' });
        return;
      }

      // Get customer details
      const customer = await db.select().from(customers).where(eq(customers.id, booking.customerId)).get();

      if (!customer) {
        res.status(404).json({ success: false, error: 'Customer not found' });
        return;
      }

      // Get hotel name if hotel_id exists
      let hotelName = 'غير محدد';
      if (booking.hotelId) {
        const hotel = await db.select().from(hotels).where(eq(hotels.id, booking.hotelId)).get();
        hotelName = hotel?.name || 'غير محدد';
      }

      // Get company settings
      const companyPhoneSetting = await db.select()
        .from(settingsTable)
        .where(eq(settingsTable.key, 'company_phone'))
        .get();

      const data = {
        ...booking,
        customerName: customer.name,
        customerPhone: customer.phone1,
        hotelName: hotelName,
        companyPhone: companyPhoneSetting?.value,
      };

      const result = await WhatsAppService.sendBookingReceipt(data);

      res.json({
        success: true,
        message: 'WhatsApp link generated successfully',
        data: result,
      });
    } catch (error: any) {
      console.error('Error sending booking receipt:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to generate WhatsApp link',
      });
    }
  }
);

/**
 * POST /whatsapp/send-payment-confirmation/:paymentId
 * Send payment confirmation via WhatsApp
 */
router.post(
  '/send-payment-confirmation/:paymentId',
  authenticate,
  authorize('payments', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const paymentId = parseInt(req.params.paymentId);

      // Get payment details
      const payment = await db.select().from(payments).where(eq(payments.id, paymentId)).get();

      if (!payment) {
        res.status(404).json({ success: false, error: 'Payment not found' });
        return;
      }

      // Get booking
      const booking = await db.select().from(bookings).where(eq(bookings.id, payment.bookingId)).get();

      if (!booking) {
        res.status(404).json({ success: false, error: 'Booking not found' });
        return;
      }

      // Get customer
      const customer = await db.select().from(customers).where(eq(customers.id, booking.customerId)).get();

      if (!customer) {
        res.status(404).json({ success: false, error: 'Customer not found' });
        return;
      }

      const data = {
        customerName: customer.name,
        customerPhone: customer.phone1, // Use phone1 from customers table
        amount: payment.amount,
        bookingCode: booking.bookingCode,
        remaining: booking.remainingAmount,
      };

      const result = await WhatsAppService.sendPaymentConfirmation(data);

      res.json({
        success: true,
        message: 'WhatsApp link generated successfully',
        data: result,
      });
    } catch (error: any) {
      console.error('Error sending payment confirmation:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to generate WhatsApp link',
      });
    }
  }
);

/**
 * POST /whatsapp/send-follow-up/:leadId
 * Send follow-up message via WhatsApp
 */
router.post(
  '/send-follow-up/:leadId',
  authenticate,
  authorize('customers', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const leadId = parseInt(req.params.leadId);

      // Get lead details
      const lead = await db.select().from(leads).where(eq(leads.id, leadId)).get();

      if (!lead) {
        res.status(404).json({ success: false, error: 'Lead not found' });
        return;
      }

      // Get company settings
      const companyPhoneSetting = await db.select()
        .from(settingsTable)
        .where(eq(settingsTable.key, 'company_phone'))
        .get();

      const data = {
        ...lead,
        companyPhone: companyPhoneSetting?.value,
      };

      const result = await WhatsAppService.sendFollowUpMessage(data);

      res.json({
        success: true,
        message: 'WhatsApp link generated successfully',
        data: result,
      });
    } catch (error: any) {
      console.error('Error sending follow-up:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to generate WhatsApp link',
      });
    }
  }
);

/**
 * POST /whatsapp/send-trip-reminder/:bookingId
 * Send trip reminder via WhatsApp
 */
router.post(
  '/send-trip-reminder/:bookingId',
  authenticate,
  authorize('bookings', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const bookingId = parseInt(req.params.bookingId);

      // Get booking details
      const booking = await db.select().from(bookings).where(eq(bookings.id, bookingId)).get();

      if (!booking) {
        res.status(404).json({ success: false, error: 'Booking not found' });
        return;
      }

      // Get customer
      const customer = await db.select().from(customers).where(eq(customers.id, booking.customerId)).get();

      if (!customer) {
        res.status(404).json({ success: false, error: 'Customer not found' });
        return;
      }

      const data = {
        ...booking,
        customerName: customer.name,
        customerPhone: customer.phone1, // Use phone1 from customers table
      };

      const result = await WhatsAppService.sendTripReminder(data);

      res.json({
        success: true,
        message: 'WhatsApp link generated successfully',
        data: result,
      });
    } catch (error: any) {
      console.error('Error sending trip reminder:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to generate WhatsApp link',
      });
    }
  }
);

/**
 * GET /whatsapp/status
 * Get WhatsApp session status
 */
router.get(
  '/status',
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const status = await WhatsAppService.getSessionStatus();

      res.json({
        success: true,
        data: status,
      });
    } catch (error: any) {
      console.error('Error getting status:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to get status',
      });
    }
  }
);

/**
 * GET /whatsapp/messages
 * Get message history
 */
router.get(
  '/messages',
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { relatedType, relatedId, status, limit } = req.query;

      const messages = await WhatsAppService.getMessageHistory({
        relatedType: relatedType as string,
        relatedId: relatedId ? parseInt(relatedId as string) : undefined,
        status: status as string,
        limit: limit ? parseInt(limit as string) : 50,
      });

      res.json({
        success: true,
        data: messages,
      });
    } catch (error: any) {
      console.error('Error getting messages:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to get messages',
      });
    }
  }
);

export default router;

