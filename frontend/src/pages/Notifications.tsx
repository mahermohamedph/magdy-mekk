import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { Bell, Check, CheckCheck, Trash } from 'lucide-react';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/ar';

dayjs.extend(relativeTime);
dayjs.locale('ar');

export const Notifications = () => {
  const queryClient = useQueryClient();

  const { data: notifications, isLoading, error } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      try {
        const response = await api.get('/notifications');
        return response.data.data;
      } catch (error: any) {
        console.error('Failed to fetch notifications:', error);
        if (error.response?.status === 401) {
          toast.error('يجب تسجيل الدخول لعرض الإشعارات');
        }
        throw error;
      }
    },
    retry: 1,
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.put(`/notifications/${id}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('تم تحديث الإشعار');
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      await api.put('/notifications/mark-all-read');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('تم تعليم جميع الإشعارات كمقروءة');
    },
    onError: (error: any) => {
      console.error('Mark all as read error:', error);
      toast.error('فشل تحديث الإشعارات');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/notifications/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('تم حذف الإشعار');
    },
  });

  const unreadCount = notifications?.filter((n: any) => !n.read).length || 0;

  const getNotificationIcon = (type: string) => {
    const typeColors: any = {
      booking: 'bg-blue-100 text-blue-600',
      payment: 'bg-green-100 text-green-600',
      alert: 'bg-red-100 text-red-600',
      info: 'bg-gray-100 text-gray-600',
    };
    return typeColors[type] || 'bg-gray-100 text-gray-600';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Bell className="w-8 h-8 text-primary-600" />
          <div>
            <h1 className="text-3xl font-bold">الإشعارات</h1>
            {unreadCount > 0 && (
              <p className="text-sm text-gray-600">{unreadCount} إشعار غير مقروء</p>
            )}
          </div>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={() => markAllAsReadMutation.mutate()}
            disabled={markAllAsReadMutation.isPending}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
          >
            <CheckCheck className="w-5 h-5" />
            تحديد الكل كمقروء
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      ) : notifications?.length === 0 ? (
        <div className="bg-white p-12 rounded-lg shadow-md text-center">
          <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-xl text-gray-600">لا توجد إشعارات</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications?.map((notification: any) => (
            <div
              key={notification.id}
              className={`bg-white p-4 rounded-lg shadow-md hover:shadow-lg transition-all ${
                !notification.read ? 'border-r-4 border-primary-500' : 'opacity-75'
              }`}
            >
              <div className="flex items-start gap-4">
                <div className={`p-3 rounded-full ${getNotificationIcon(notification.type)}`}>
                  <Bell className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-lg mb-1">{notification.title}</h3>
                  <p className="text-gray-700 mb-2">{notification.body}</p>
                  <p className="text-sm text-gray-500">
                    {dayjs(notification.createdAt).fromNow()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {!notification.read && (
                    <button
                      onClick={() => markAsReadMutation.mutate(notification.id)}
                      className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                      title="تحديد كمقروء"
                    >
                      <Check className="w-5 h-5" />
                    </button>
                  )}
                  <button
                    onClick={() => {
                      if (window.confirm('هل أنت متأكد من حذف هذا الإشعار؟')) {
                        deleteMutation.mutate(notification.id);
                      }
                    }}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                    title="حذف"
                  >
                    <Trash className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};



