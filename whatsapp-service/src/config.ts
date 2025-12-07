export const config = {
  port: process.env.PORT || 4001,
  nodeEnv: process.env.NODE_ENV || 'development',
  mainBackendUrl: process.env.MAIN_BACKEND_URL || 'http://localhost:4000',
  databasePath: process.env.DATABASE_PATH || './data/whatsapp.db',
  whatsapp: {
    sessionName: process.env.WHATSAPP_SESSION_NAME || 'tourism-system',
    maxRetries: parseInt(process.env.WHATSAPP_MAX_RETRIES || '3'),
    retryDelay: parseInt(process.env.WHATSAPP_RETRY_DELAY || '5000'),
  },
  messageQueue: {
    enabled: process.env.MESSAGE_QUEUE_ENABLED !== 'false',
    rateLimit: parseInt(process.env.MESSAGE_RATE_LIMIT || '20'),
    rateWindow: parseInt(process.env.MESSAGE_RATE_WINDOW || '60000'),
  },
  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
};

