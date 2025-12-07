import { Server as HTTPServer } from 'http';
import { Server as SocketServer } from 'socket.io';

let io: SocketServer | null = null;

// Parse CORS_ORIGIN - support both string and comma-separated values
const getCorsOrigin = (): string | string[] => {
  const corsOrigin = process.env.CORS_ORIGIN;
  const nodeEnv = process.env.NODE_ENV || 'development';
  if (!corsOrigin) {
    return nodeEnv === 'production' 
      ? ['http://localhost:7701'] 
      : ['http://localhost:7701', 'http://93.127.142.203:7701'];
  }
  // If comma-separated, split into array
  if (corsOrigin.includes(',')) {
    return corsOrigin.split(',').map(origin => origin.trim());
  }
  return corsOrigin;
};

export const initializeSocket = (server: HTTPServer): SocketServer => {
  io = new SocketServer(server, {
    cors: {
      origin: getCorsOrigin(),
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'], // Support both transports
  });

  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });

    socket.on('join-room', (room: string) => {
      socket.join(room);
      console.log(`Socket ${socket.id} joined room ${room}`);
    });

    socket.on('leave-room', (room: string) => {
      socket.leave(room);
      console.log(`Socket ${socket.id} left room ${room}`);
    });
  });

  return io;
};

export const getIO = (): SocketServer => {
  if (!io) {
    throw new Error('Socket.io not initialized');
  }
  return io;
};

// Emit events
export const emitBookingCreated = (booking: any) => {
  if (io) {
    io.emit('booking:created', booking);
  }
};

export const emitBookingUpdated = (booking: any) => {
  if (io) {
    io.emit('booking:updated', booking);
  }
};

export const emitPaymentCreated = (payment: any) => {
  if (io) {
    io.emit('payment:created', payment);
  }
};

export const emitNotification = (notification: any) => {
  if (io) {
    if (notification.userId) {
      io.to(`user-${notification.userId}`).emit('notification', notification);
    } else {
      io.emit('notification', notification);
    }
  }
};

export const emitAlert = (alert: any) => {
  if (io) {
    io.emit('alert', alert);
  }
};



