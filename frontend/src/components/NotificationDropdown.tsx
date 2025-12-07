import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/auth';
import { 
  Bell, 
  X, 
  Check, 
  CheckCheck, 
  Trash2, 
  AlertCircle, 
  Info,
  AlertTriangle,
  CheckCircle,
  DollarSign,
  Users,
  Calendar,
  Package,
  TrendingUp,
  Clock,
  XCircle,
} from 'lucide-react';
import api from '@/lib/api';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/ar';

dayjs.extend(relativeTime);
dayjs.locale('ar');

interface NotificationDropdownProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationDropdown = ({ isOpen, onClose }: NotificationDropdownProps) => {
  const dropdownRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  // Fetch notifications
  const { data: notifications, isLoading, error } = useQuery({
    queryKey: ['notifications', filter],
    queryFn: async () => {
      try {
        console.log('🔔 Fetching notifications, filter:', filter);
        const params = filter === 'unread' ? { unread: 'true' } : {};
        const response = await api.get('/notifications', { params });
        console.log('✅ Notifications received:', response.data.data?.length || 0, 'notifications');
        console.log('📦 Full response:', response.data);
        return response.data.data || [];
      } catch (error: any) {
        // Silently fail if unauthorized
        if (error.response?.status === 401) {
          console.warn('❌ Notifications require authentication');
          return [];
        }
        console.error('❌ Failed to fetch notifications:', error);
        throw error;
      }
    },
    enabled: isOpen && !!useAuthStore.getState().accessToken, // Only fetch if authenticated and open
    refetchInterval: isOpen ? 5000 : false, // Only refresh when open
    retry: false, // Don't retry on auth errors
  });

  // Debug logging
  useEffect(() => {
    if (isOpen) {
      const accessToken = useAuthStore.getState().accessToken;
      const user = useAuthStore.getState().user;
      console.log('🔍 NotificationDropdown Debug:', {
        isOpen,
        hasToken: !!accessToken,
        userId: user?.id,
        userName: user?.name,
        filter,
        notificationsCount: notifications?.length || 0,
        isLoading,
        error: error?.message,
        enabled: isOpen && !!accessToken,
      });
      
      if (!accessToken) {
        console.error('❌ NO TOKEN! User not authenticated!');
      }
      if (!notifications || notifications.length === 0) {
        console.warn('⚠️ No notifications received or empty array');
      }
    }
  }, [isOpen, notifications, isLoading, error, filter]);

  // Mark as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.put(`/notifications/${id}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  // Mark all as read mutation
  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      await api.put('/notifications/read-all');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  // Delete notification mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/notifications/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const getNotificationIcon = (type: string) => {
    const iconProps = { className: 'w-5 h-5' };
    
    switch (type) {
      case 'payment_due':
        return <DollarSign {...iconProps} className="w-5 h-5 text-red-600" />;
      case 'payment_received':
        return <CheckCircle {...iconProps} className="w-5 h-5 text-green-600" />;
      case 'booking_created':
        return <Calendar {...iconProps} className="w-5 h-5 text-blue-600" />;
      case 'booking_updated':
        return <Info {...iconProps} className="w-5 h-5 text-blue-600" />;
      case 'booking_cancelled':
        return <XCircle {...iconProps} className="w-5 h-5 text-red-600" />;
      case 'trip_upcoming':
        return <Clock {...iconProps} className="w-5 h-5 text-orange-600" />;
      case 'customer_new':
        return <Users {...iconProps} className="w-5 h-5 text-purple-600" />;
      case 'package_expiring':
        return <Package {...iconProps} className="w-5 h-5 text-yellow-600" />;
      case 'alert':
        return <AlertTriangle {...iconProps} className="w-5 h-5 text-yellow-600" />;
      case 'success':
        return <CheckCircle {...iconProps} className="w-5 h-5 text-green-600" />;
      case 'error':
        return <AlertCircle {...iconProps} className="w-5 h-5 text-red-600" />;
      case 'info':
        return <Info {...iconProps} className="w-5 h-5 text-blue-600" />;
      default:
        return <Bell {...iconProps} className="w-5 h-5 text-gray-600" />;
    }
  };

  const getNotificationBg = (type: string, read: boolean) => {
    if (read) return 'bg-gray-50';
    
    switch (type) {
      case 'payment_due':
      case 'booking_cancelled':
      case 'error':
        return 'bg-red-50 border-r-4 border-red-500';
      case 'payment_received':
      case 'success':
        return 'bg-green-50 border-r-4 border-green-500';
      case 'alert':
      case 'package_expiring':
        return 'bg-yellow-50 border-r-4 border-yellow-500';
      case 'trip_upcoming':
        return 'bg-orange-50 border-r-4 border-orange-500';
      default:
        return 'bg-blue-50 border-r-4 border-blue-500';
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'high':
        return <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded-full font-bold">🔥 عاجل</span>;
      case 'medium':
        return <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 text-xs rounded-full font-bold">⚠️ مهم</span>;
      case 'low':
        return <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full font-bold">ℹ️ عادي</span>;
      default:
        return null;
    }
  };

  const handleNotificationClick = (notification: any) => {
    if (!notification.read) {
      markAsReadMutation.mutate(notification.id);
    }
    // Navigate to related page if needed
    if (notification.relatedBookingId) {
      // You can add navigation logic here
    }
  };

  const unreadCount = notifications?.filter((n: any) => !n.read).length || 0;

  if (!isOpen) return null;

  return (
    <div
      ref={dropdownRef}
      className="absolute left-0 mt-2 w-96 bg-white rounded-xl shadow-2xl border-2 border-gray-200 z-50 max-h-[600px] overflow-hidden flex flex-col animate-in fade-in slide-in-from-top-2 duration-200"
      style={{ top: '100%' }}
    >
      {/* Header */}
      <div className="bg-gradient-to-l from-primary-500 to-primary-600 text-white p-4 sticky top-0 z-10">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <Bell className="w-5 h-5" />
            الإشعارات
          </h3>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/20 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
            <span>{unreadCount} غير مقروء</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-white/50"></div>
            <span>{notifications?.length || 0} إجمالي</span>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mt-3">
          <button
            onClick={() => setFilter('all')}
            className={`flex-1 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              filter === 'all'
                ? 'bg-white text-primary-600 shadow-md'
                : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            الكل
          </button>
          <button
            onClick={() => setFilter('unread')}
            className={`flex-1 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              filter === 'unread'
                ? 'bg-white text-primary-600 shadow-md'
                : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            غير مقروء
          </button>
        </div>
      </div>

      {/* Actions */}
      {notifications && notifications.length > 0 && (
        <div className="px-4 py-2 border-b bg-gray-50 flex items-center gap-2">
          <button
            onClick={() => markAllAsReadMutation.mutate()}
            disabled={unreadCount === 0}
            className="flex items-center gap-1 px-3 py-1.5 text-xs bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            تحديد الكل كمقروء
          </button>
        </div>
      )}

      {/* Notifications List */}
      <div className="overflow-y-auto flex-1">
        {isLoading ? (
          <div className="p-8 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            <p className="text-gray-600 mt-2">جاري التحميل...</p>
          </div>
        ) : !notifications || notifications.length === 0 ? (
          <div className="p-12 text-center">
            <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 font-medium">لا توجد إشعارات</p>
            <p className="text-gray-400 text-sm mt-1">
              {filter === 'unread' ? 'لا توجد إشعارات غير مقروءة' : 'ستظهر الإشعارات هنا'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {notifications.map((notification: any) => (
              <div
                key={notification.id}
                onClick={() => handleNotificationClick(notification)}
                className={`p-4 hover:bg-gray-100 transition-colors cursor-pointer ${getNotificationBg(
                  notification.type,
                  notification.read
                )}`}
              >
                <div className="flex items-start gap-3">
                  {/* Icon */}
                  <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                    notification.read ? 'bg-gray-200' : 'bg-white shadow-md'
                  }`}>
                    {getNotificationIcon(notification.type)}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h4 className={`font-bold text-sm ${notification.read ? 'text-gray-700' : 'text-gray-900'}`}>
                        {notification.title}
                      </h4>
                      {notification.priority && getPriorityBadge(notification.priority)}
                    </div>
                    
                    <p className={`text-sm mb-2 ${notification.read ? 'text-gray-500' : 'text-gray-700'}`}>
                      {notification.body}
                    </p>

                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-500 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {dayjs(notification.createdAt).fromNow()}
                      </span>

                      {/* Actions */}
                      <div className="flex items-center gap-1">
                        {!notification.read && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              markAsReadMutation.mutate(notification.id);
                            }}
                            className="p-1 hover:bg-white rounded transition-colors"
                            title="تحديد كمقروء"
                          >
                            <Check className="w-3.5 h-3.5 text-green-600" />
                          </button>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (window.confirm('هل تريد حذف هذا الإشعار؟')) {
                              deleteMutation.mutate(notification.id);
                            }
                          }}
                          className="p-1 hover:bg-red-100 rounded transition-colors"
                          title="حذف"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-red-600" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      {notifications && notifications.length > 0 && (
        <div className="border-t p-3 bg-gray-50 text-center">
          <button
            onClick={onClose}
            className="text-sm text-primary-600 hover:text-primary-700 font-medium"
          >
            إغلاق
          </button>
        </div>
      )}
    </div>
  );
};


