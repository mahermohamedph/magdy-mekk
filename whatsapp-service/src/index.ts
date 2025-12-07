import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { initDatabase } from './db/index.js';
import { getWhatsAppClient } from './whatsapp-client.js';
import { getMessageQueue } from './services/message-queue.js';

// Import routes
import sessionRoutes from './routes/session.js';
import messageRoutes from './routes/message.js';
import templateRoutes from './routes/template.js';

const app = express();

// Middleware
app.use(cors({
  origin: config.mainBackendUrl,
  credentials: true,
}));
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({
    success: true,
    service: 'WhatsApp Service',
    status: 'running',
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use('/session', sessionRoutes);
app.use('/message', messageRoutes);
app.use('/template', templateRoutes);

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    error: err.message || 'Internal server error',
  });
});

// Initialize
async function start() {
  try {
    console.log('🚀 Starting WhatsApp Service...');

    // Initialize database
    initDatabase();

    // Start WhatsApp client
    const client = getWhatsAppClient();
    await client.start();

    // Start message queue
    const queue = getMessageQueue();
    queue.start();

    // Start Express server
    app.listen(config.port, () => {
      console.log('========================================');
      console.log(`✅ WhatsApp Service running on port ${config.port}`);
      console.log(`🌍 Main Backend: ${config.mainBackendUrl}`);
      console.log(`📊 Environment: ${config.nodeEnv}`);
      console.log('========================================');
    });
  } catch (error) {
    console.error('❌ Failed to start WhatsApp Service:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('⏹️ SIGTERM received, shutting down gracefully...');

  const client = getWhatsAppClient();
  await client.stop();

  const queue = getMessageQueue();
  queue.stop();

  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('⏹️ SIGINT received, shutting down gracefully...');

  const client = getWhatsAppClient();
  await client.stop();

  const queue = getMessageQueue();
  queue.stop();

  process.exit(0);
});

// Start the service
start();

