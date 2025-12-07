import { db, whatsappMessages } from '../db/index.js';
import { eq, and } from 'drizzle-orm';
import { getWhatsAppClient } from '../whatsapp-client.js';
import { config } from '../config.js';

interface QueueStats {
  sent: number;
  failed: number;
  pending: number;
  lastProcessed: Date | null;
}

class MessageQueue {
  private isProcessing = false;
  private processInterval: NodeJS.Timeout | null = null;
  private stats: QueueStats = {
    sent: 0,
    failed: 0,
    pending: 0,
    lastProcessed: null,
  };

  // Rate limiting
  private messagesSent = 0;
  private windowStart = Date.now();

  start() {
    if (this.processInterval) {
      console.warn('⚠️ Message queue is already running');
      return;
    }

    console.log('▶️ Starting message queue processor...');

    // Process queue every 10 seconds
    this.processInterval = setInterval(() => {
      this.processQueue();
    }, 10000);

    // Initial process
    this.processQueue();
  }

  stop() {
    if (this.processInterval) {
      clearInterval(this.processInterval);
      this.processInterval = null;
      console.log('⏹️ Message queue processor stopped');
    }
  }

  private async processQueue() {
    if (this.isProcessing) {
      return; // Already processing
    }

    this.isProcessing = true;

    try {
      // Check rate limit
      if (!this.canSendMessage()) {
        console.log('⏳ Rate limit reached, waiting...');
        this.isProcessing = false;
        return;
      }

      // Get pending messages
      const pendingMessages = await db.query.whatsappMessages.findMany({
        where: and(
          eq(whatsappMessages.status, 'pending'),
          // Only messages that haven't exceeded retry limit
        ),
        limit: 10,
        orderBy: (messages, { asc }) => [asc(messages.createdAt)],
      });

      this.stats.pending = pendingMessages.length;

      for (const message of pendingMessages) {
        if (!this.canSendMessage()) {
          break; // Stop if rate limit reached
        }

        await this.processMessage(message);
      }

      this.stats.lastProcessed = new Date();
    } catch (error) {
      console.error('❌ Error processing message queue:', error);
    } finally {
      this.isProcessing = false;
    }
  }

  private async processMessage(message: typeof whatsappMessages.$inferSelect) {
    const client = getWhatsAppClient();

    try {
      // Check if client is ready
      const status = client.getStatus();
      if (!status.isReady) {
        console.log('⏳ WhatsApp client not ready, skipping...');
        return;
      }

      // Send message
      if (message.type === 'text') {
        await client.sendMessage(message.to, message.message);
      } else if (message.type === 'document' && message.mediaPath) {
        await client.sendMedia(message.to, message.mediaPath, message.message);
      }

      // Update message status
      await db
        .update(whatsappMessages)
        .set({
          status: 'sent',
          sentAt: new Date().toISOString(),
        })
        .where(eq(whatsappMessages.id, message.id));

      this.stats.sent++;
      this.trackMessage();

      console.log(`✅ Message sent to ${message.to}`);
    } catch (error) {
      console.error(`❌ Failed to send message to ${message.to}:`, error);

      const newRetryCount = message.retryCount + 1;
      const maxRetries = message.maxRetries;

      if (newRetryCount >= maxRetries) {
        // Mark as failed
        await db
          .update(whatsappMessages)
          .set({
            status: 'failed',
            retryCount: newRetryCount,
            errorMessage: String(error),
          })
          .where(eq(whatsappMessages.id, message.id));

        this.stats.failed++;
      } else {
        // Increment retry count
        await db
          .update(whatsappMessages)
          .set({
            retryCount: newRetryCount,
            errorMessage: String(error),
          })
          .where(eq(whatsappMessages.id, message.id));
      }
    }
  }

  private canSendMessage(): boolean {
    if (!config.messageQueue.enabled) {
      return true;
    }

    const now = Date.now();
    const timeWindow = config.messageQueue.rateWindow;
    const rateLimit = config.messageQueue.rateLimit;

    // Reset window if expired
    if (now - this.windowStart > timeWindow) {
      this.messagesSent = 0;
      this.windowStart = now;
    }

    return this.messagesSent < rateLimit;
  }

  private trackMessage() {
    this.messagesSent++;
  }

  getStats(): QueueStats {
    return { ...this.stats };
  }
}

// Singleton instance
let messageQueueInstance: MessageQueue | null = null;

export function getMessageQueue(): MessageQueue {
  if (!messageQueueInstance) {
    messageQueueInstance = new MessageQueue();
  }
  return messageQueueInstance;
}

