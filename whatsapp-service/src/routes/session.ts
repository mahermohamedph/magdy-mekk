import { Router, Request, Response } from 'express';
import { getWhatsAppClient } from '../whatsapp-client.js';
import { db } from '../db/index.js';

const router = Router();

/**
 * GET /session/status
 * Get current WhatsApp session status
 */
router.get('/status', async (req: Request, res: Response): Promise<void> => {
  try {
    const client = getWhatsAppClient();
    const status = client.getStatus();

    // Get latest session from database
    const session = await db.query.whatsappSessions.findFirst({
      orderBy: (sessions, { desc }) => [desc(sessions.id)],
    });

    res.json({
      success: true,
      data: {
        ...status,
        session: session || null,
      },
    });
  } catch (error) {
    console.error('Error getting session status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get session status',
    });
  }
});

/**
 * GET /session/qr
 * Get current QR code
 */
router.get('/qr', async (req: Request, res: Response): Promise<void> => {
  try {
    const client = getWhatsAppClient();
    const qrCode = client.getQRCode();

    if (!qrCode) {
      res.status(404).json({
        success: false,
        error: 'No QR code available. Client might be connected or not initialized.',
      });
      return;
    }

    res.json({
      success: true,
      data: {
        qrCode,
      },
    });
  } catch (error) {
    console.error('Error getting QR code:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get QR code',
    });
  }
});

/**
 * POST /session/restart
 * Restart WhatsApp client
 */
router.post('/restart', async (req: Request, res: Response): Promise<void> => {
  try {
    const client = getWhatsAppClient();

    await client.stop();
    await new Promise((resolve) => setTimeout(resolve, 2000)); // Wait 2 seconds
    await client.start();

    res.json({
      success: true,
      message: 'WhatsApp client restarted successfully',
    });
  } catch (error) {
    console.error('Error restarting client:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to restart WhatsApp client',
    });
  }
});

export default router;

