import { Client, LocalAuth, MessageMedia } from 'whatsapp-web.js';
import qrcodeTerminal from 'qrcode-terminal';
import qrcode from 'qrcode';
import { eq } from 'drizzle-orm';
import { db, whatsappSessions, whatsappLogs } from './db/index.js';
import { config } from './config.js';

export class WhatsAppClient {
  private client: Client | null = null;
  private qrCodeData: string | null = null;
  private isReady = false;
  private reconnectAttempts = 0;

  constructor() {
    this.initialize();
  }

  private initialize() {
    console.log('🚀 Initializing WhatsApp Client...');

    this.client = new Client({
      authStrategy: new LocalAuth({
        clientId: config.whatsapp.sessionName,
      }),
      puppeteer: {
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      },
    });

    this.setupEventHandlers();
  }

  private setupEventHandlers() {
    if (!this.client) return;

    // QR Code event
    this.client.on('qr', async (qr) => {
      console.log('📱 QR Code generated');
      qrcodeTerminal.generate(qr, { small: true });

      try {
        // Generate base64 QR code for API
        this.qrCodeData = await qrcode.toDataURL(qr);

        // Log to database
        await this.logAction('qr_generated', { qr: this.qrCodeData });

        // Update session
        await db
          .insert(whatsappSessions)
          .values({
            qrCode: this.qrCodeData,
            status: 'connecting',
          })
          .onConflictDoUpdate({
            target: whatsappSessions.id,
            set: {
              qrCode: this.qrCodeData,
              status: 'connecting',
              updatedAt: new Date().toISOString(),
            },
          });
      } catch (error) {
        console.error('❌ Error generating QR code:', error);
        await this.logAction('qr_error', { error: String(error) }, 'error');
      }
    });

    // Ready event
    this.client.on('ready', async () => {
      console.log('✅ WhatsApp Client is ready!');
      this.isReady = true;
      this.reconnectAttempts = 0;
      this.qrCodeData = null;

      const clientInfo = this.client?.info;

      try {
        await db
          .insert(whatsappSessions)
          .values({
            phone: clientInfo?.wid?.user || null,
            status: 'connected',
            connectedAt: new Date().toISOString(),
          })
          .onConflictDoUpdate({
            target: whatsappSessions.id,
            set: {
              phone: clientInfo?.wid?.user || null,
              status: 'connected',
              connectedAt: new Date().toISOString(),
              qrCode: null,
              updatedAt: new Date().toISOString(),
            },
          });

        await this.logAction('connected', { phone: clientInfo?.wid?.user });
      } catch (error) {
        console.error('❌ Error updating session:', error);
      }
    });

    // Authenticated event
    this.client.on('authenticated', async () => {
      console.log('🔐 WhatsApp authenticated');
      await this.logAction('authenticated', {});
    });

    // Authentication failure
    this.client.on('auth_failure', async (error) => {
      console.error('❌ Authentication failed:', error);
      await this.logAction('auth_failure', { error: String(error) }, 'error');

      await db
        .insert(whatsappSessions)
        .values({
          status: 'failed',
          lastError: String(error),
        })
        .onConflictDoUpdate({
          target: whatsappSessions.id,
          set: {
            status: 'failed',
            lastError: String(error),
            updatedAt: new Date().toISOString(),
          },
        });
    });

    // Disconnected event
    this.client.on('disconnected', async (reason) => {
      console.warn('⚠️ WhatsApp disconnected:', reason);
      this.isReady = false;

      await this.logAction('disconnected', { reason }, 'warn');

      await db
        .insert(whatsappSessions)
        .values({
          status: 'disconnected',
          disconnectedAt: new Date().toISOString(),
        })
        .onConflictDoUpdate({
          target: whatsappSessions.id,
          set: {
            status: 'disconnected',
            disconnectedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        });

      // Auto reconnect
      if (this.reconnectAttempts < config.whatsapp.maxRetries) {
        this.reconnectAttempts++;
        console.log(`🔄 Attempting to reconnect (${this.reconnectAttempts}/${config.whatsapp.maxRetries})...`);
        setTimeout(() => this.start(), config.whatsapp.retryDelay);
      }
    });

    // Message event (optional: log received messages)
    this.client.on('message', async (message) => {
      await this.logAction('message_received', {
        from: message.from,
        body: message.body,
      });
    });
  }

  async start() {
    try {
      console.log('▶️ Starting WhatsApp Client...');
      await this.client?.initialize();
    } catch (error) {
      console.error('❌ Failed to start WhatsApp Client:', error);
      await this.logAction('start_error', { error: String(error) }, 'error');
      throw error;
    }
  }

  async stop() {
    try {
      console.log('⏹️ Stopping WhatsApp Client...');
      await this.client?.destroy();
      this.isReady = false;
    } catch (error) {
      console.error('❌ Failed to stop WhatsApp Client:', error);
      throw error;
    }
  }

  async sendMessage(to: string, message: string): Promise<boolean> {
    if (!this.isReady || !this.client) {
      throw new Error('WhatsApp client is not ready');
    }

    try {
      // Format phone number (add country code if needed)
      const formattedPhone = this.formatPhoneNumber(to);
      const chatId = `${formattedPhone}@c.us`;

      await this.client.sendMessage(chatId, message);
      await this.logAction('message_sent', { to: formattedPhone, message });

      return true;
    } catch (error) {
      console.error('❌ Failed to send message:', error);
      await this.logAction('message_failed', { to, error: String(error) }, 'error');
      throw error;
    }
  }

  async sendMedia(to: string, mediaPath: string, caption?: string): Promise<boolean> {
    if (!this.isReady || !this.client) {
      throw new Error('WhatsApp client is not ready');
    }

    try {
      const formattedPhone = this.formatPhoneNumber(to);
      const chatId = `${formattedPhone}@c.us`;

      const media = MessageMedia.fromFilePath(mediaPath);
      await this.client.sendMessage(chatId, media, { caption });

      await this.logAction('media_sent', { to: formattedPhone, mediaPath, caption });

      return true;
    } catch (error) {
      console.error('❌ Failed to send media:', error);
      await this.logAction('media_failed', { to, error: String(error) }, 'error');
      throw error;
    }
  }

  getStatus() {
    return {
      isReady: this.isReady,
      hasQR: !!this.qrCodeData,
      qrCode: this.qrCodeData,
      reconnectAttempts: this.reconnectAttempts,
    };
  }

  getQRCode() {
    return this.qrCodeData;
  }

  private formatPhoneNumber(phone: string): string {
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

  private async logAction(action: string, data: any, level: 'info' | 'warn' | 'error' = 'info') {
    try {
      await db.insert(whatsappLogs).values({
        action,
        data: JSON.stringify(data),
        level,
      });
    } catch (error) {
      console.error('Failed to log action:', error);
    }
  }
}

// Singleton instance
let whatsappClientInstance: WhatsAppClient | null = null;

export function getWhatsAppClient(): WhatsAppClient {
  if (!whatsappClientInstance) {
    whatsappClientInstance = new WhatsAppClient();
  }
  return whatsappClientInstance;
}

