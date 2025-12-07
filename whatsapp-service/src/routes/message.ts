import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { db, whatsappMessages } from '../db/index.js';
import { getWhatsAppClient } from '../whatsapp-client.js';
import { formatPhoneNumber, isValidEgyptianPhone } from '../services/phone-formatter.js';
import { getRenderedTemplate } from '../services/template-engine.js';
import { generateBookingReceipt, ReceiptData } from '../services/pdf-generator.js';
import { getMessageQueue } from '../services/message-queue.js';

const router = Router();

// Validation schemas
const sendMessageSchema = z.object({
  to: z.string().min(10),
  message: z.string().min(1),
  type: z.enum(['text', 'document']).optional().default('text'),
  sendNow: z.boolean().optional().default(false),
});

const sendTemplateSchema = z.object({
  to: z.string().min(10),
  templateName: z.string(),
  variables: z.record(z.any()),
  sendNow: z.boolean().optional().default(false),
});

const sendReceiptSchema = z.object({
  to: z.string().min(10),
  receiptData: z.object({
    bookingCode: z.string(),
    customerName: z.string(),
    customerPhone: z.string(),
    tripDate: z.string(),
    city: z.string(),
    hotel: z.string(),
    nights: z.number(),
    adults: z.number(),
    children: z.number(),
    totalPrice: z.number(),
    paidAmount: z.number(),
    remainingAmount: z.number(),
    paymentMethod: z.string().optional(),
    companyName: z.string().optional(),
    companyPhone: z.string().optional(),
    companyPolicy: z.string().optional(),
  }),
  sendNow: z.boolean().optional().default(true),
});

/**
 * POST /message/send
 * Send a text message
 */
router.post('/send', async (req: Request, res: Response): Promise<void> => {
  try {
    const data = sendMessageSchema.parse(req.body);

    // Validate phone number
    if (!isValidEgyptianPhone(data.to)) {
      res.status(400).json({
        success: false,
        error: 'Invalid Egyptian phone number',
      });
      return;
    }

    const formattedPhone = formatPhoneNumber(data.to);

    // Insert message to database
    const [message] = await db
      .insert(whatsappMessages)
      .values({
        to: formattedPhone,
        message: data.message,
        type: data.type,
        status: data.sendNow ? 'pending' : 'pending',
      })
      .returning();

    // If send now, try to send immediately
    if (data.sendNow) {
      try {
        const client = getWhatsAppClient();
        const status = client.getStatus();

        if (status.isReady) {
          await client.sendMessage(formattedPhone, data.message);

          // Update status
          await db
            .update(whatsappMessages)
            .set({
              status: 'sent',
              sentAt: new Date().toISOString(),
            })
            .where(eq(whatsappMessages.id, message.id));

          res.json({
            success: true,
            message: 'Message sent successfully',
            data: { messageId: message.id, status: 'sent' },
          });
          return;
        }
      } catch (error) {
        console.error('Failed to send immediately:', error);
        // Will be queued
      }
    }

    res.json({
      success: true,
      message: 'Message queued successfully',
      data: { messageId: message.id, status: 'pending' },
    });
  } catch (error) {
    console.error('Error sending message:', error);

    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors,
      });
      return;
    }

    res.status(500).json({
      success: false,
      error: 'Failed to send message',
    });
  }
});

/**
 * POST /message/send-template
 * Send a templated message
 */
router.post('/send-template', async (req: Request, res: Response): Promise<void> => {
  try {
    const data = sendTemplateSchema.parse(req.body);

    // Validate phone number
    if (!isValidEgyptianPhone(data.to)) {
      res.status(400).json({
        success: false,
        error: 'Invalid Egyptian phone number',
      });
      return;
    }

    const formattedPhone = formatPhoneNumber(data.to);

    // Render template
    const message = await getRenderedTemplate(data.templateName, data.variables);

    // Insert message to database
    const [messageRecord] = await db
      .insert(whatsappMessages)
      .values({
        to: formattedPhone,
        message,
        type: 'text',
        status: 'pending',
      })
      .returning();

    // If send now, try to send immediately
    if (data.sendNow) {
      try {
        const client = getWhatsAppClient();
        const status = client.getStatus();

        if (status.isReady) {
          await client.sendMessage(formattedPhone, message);

          await db
            .update(whatsappMessages)
            .set({
              status: 'sent',
              sentAt: new Date().toISOString(),
            })
            .where(eq(whatsappMessages.id, messageRecord.id));

          res.json({
            success: true,
            message: 'Template message sent successfully',
            data: { messageId: messageRecord.id, status: 'sent' },
          });
          return;
        }
      } catch (error) {
        console.error('Failed to send immediately:', error);
      }
    }

    res.json({
      success: true,
      message: 'Template message queued successfully',
      data: { messageId: messageRecord.id, status: 'pending' },
    });
  } catch (error) {
    console.error('Error sending template message:', error);

    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors,
      });
      return;
    }

    res.status(500).json({
      success: false,
      error: 'Failed to send template message',
    });
  }
});

/**
 * POST /message/send-receipt
 * Generate and send booking receipt PDF
 */
router.post('/send-receipt', async (req: Request, res: Response): Promise<void> => {
  try {
    const data = sendReceiptSchema.parse(req.body);

    // Validate phone number
    if (!isValidEgyptianPhone(data.to)) {
      res.status(400).json({
        success: false,
        error: 'Invalid Egyptian phone number',
      });
      return;
    }

    const formattedPhone = formatPhoneNumber(data.to);

    // Generate PDF
    const pdfPath = await generateBookingReceipt(data.receiptData as ReceiptData);

    // Get receipt message template
    const message = await getRenderedTemplate('booking_receipt', {
      customerName: data.receiptData.customerName,
      bookingCode: data.receiptData.bookingCode,
      tripDate: data.receiptData.tripDate,
      city: data.receiptData.city,
      hotel: data.receiptData.hotel,
      totalPrice: data.receiptData.totalPrice,
      paidAmount: data.receiptData.paidAmount,
      remainingAmount: data.receiptData.remainingAmount,
    });

    // Insert message to database
    const [messageRecord] = await db
      .insert(whatsappMessages)
      .values({
        to: formattedPhone,
        message,
        type: 'document',
        mediaPath: pdfPath,
        status: 'pending',
      })
      .returning();

    // If send now, try to send immediately
    if (data.sendNow) {
      try {
        const client = getWhatsAppClient();
        const status = client.getStatus();

        if (status.isReady) {
          await client.sendMedia(formattedPhone, pdfPath, message);

          await db
            .update(whatsappMessages)
            .set({
              status: 'sent',
              sentAt: new Date().toISOString(),
            })
            .where(eq(whatsappMessages.id, messageRecord.id));

          res.json({
            success: true,
            message: 'Receipt sent successfully',
            data: { messageId: messageRecord.id, status: 'sent', pdfPath },
          });
          return;
        }
      } catch (error) {
        console.error('Failed to send immediately:', error);
      }
    }

    res.json({
      success: true,
      message: 'Receipt queued successfully',
      data: { messageId: messageRecord.id, status: 'pending', pdfPath },
    });
  } catch (error) {
    console.error('Error sending receipt:', error);

    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors,
      });
      return;
    }

    res.status(500).json({
      success: false,
      error: 'Failed to send receipt',
    });
  }
});

/**
 * GET /message/queue/stats
 * Get message queue statistics
 */
router.get('/queue/stats', async (req: Request, res: Response): Promise<void> => {
  try {
    const queue = getMessageQueue();
    const stats = queue.getStats();

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error('Error getting queue stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get queue stats',
    });
  }
});

// Add missing import
import { eq } from 'drizzle-orm';

export default router;

