import { useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import toast from 'react-hot-toast';
import { useNotificationsStore } from '@/store/notifications';
import { useAuthStore } from '@/store/auth';

let socket: Socket | null = null;

export const useSocket = () => {
  const { isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!socket && isAuthenticated) {
      // Use environment variable or auto-detect based on hostname
      const socketUrl = import.meta.env.VITE_SOCKET_URL ||
        (window.location.hostname === '93.127.142.203'
          ? 'http://93.127.142.203:7700'
          : window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
            ? 'http://localhost:7700'
            : `${window.location.protocol}//${window.location.hostname}:7700`);

      console.log(`🔌 Connecting to Socket.IO at: ${socketUrl}`);

      socket = io(socketUrl, {
        transports: ['polling', 'websocket'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 5,
      });

      socket.on('connect', () => {
        console.log('Socket connected');
      });

      socket.on('disconnect', () => {
        console.log('Socket disconnected');
      });

      socket.on('booking:created', (data) => {
        toast.success(`حجز جديد: ${data.bookingCode}`);
      });

      socket.on('booking:updated', (data) => {
        toast(`تم تحديث الحجز: ${data.bookingCode}`, { icon: 'ℹ️' });
      });

      socket.on('payment:created', (data) => {
        toast.success('تم إضافة دفعة جديدة');
      });

      socket.on('notification', (notification) => {
        const addNotification = useNotificationsStore.getState().addNotification;
        addNotification(notification);
        toast(notification.title, {
          icon: '🔔',
        });
      });

      socket.on('alert', (alert) => {
        toast.error(alert.body || alert.message, {
          duration: 6000,
        });
      });
    }

    return () => {
      if (socket) {
        socket.disconnect();
        socket = null;
      }
    };
  }, []);

  return socket;
};

