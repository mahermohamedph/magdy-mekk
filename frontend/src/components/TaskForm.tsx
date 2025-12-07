import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { X } from 'lucide-react';
import dayjs from 'dayjs';

interface TaskFormProps {
  taskData?: any;
  onClose: () => void;
}

export const TaskForm = ({ taskData, onClose }: TaskFormProps) => {
  const queryClient = useQueryClient();
  const isEdit = !!taskData;

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    dueDate: dayjs().format('YYYY-MM-DD'),
    assignedTo: undefined as number | undefined,
    relatedBookingId: undefined as number | undefined,
    status: 'pending' as 'pending' | 'in_progress' | 'completed' | 'cancelled',
  });

  useEffect(() => {
    if (taskData) {
      setFormData({
        title: taskData.title,
        description: taskData.description || '',
        dueDate: taskData.dueDate ? dayjs(taskData.dueDate).format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
        assignedTo: taskData.assignedTo,
        relatedBookingId: taskData.relatedBookingId,
        status: taskData.status,
      });
    }
  }, [taskData]);

  const { data: users } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const response = await api.get('/users');
      return response.data.data;
    },
  });

  const { data: bookings } = useQuery({
    queryKey: ['bookings-list'],
    queryFn: async () => {
      const response = await api.get('/bookings', { params: { limit: 100 } });
      return response.data.data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (isEdit) {
        return await api.put(`/tasks/${taskData.id}`, data);
      }
      return await api.post('/tasks', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast.success(isEdit ? 'تم تحديث المهمة بنجاح' : 'تم إنشاء المهمة بنجاح');
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل حفظ المهمة');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      toast.error('يجب إدخال عنوان المهمة');
      return;
    }

    saveMutation.mutate(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold">
            {isEdit ? 'تعديل المهمة' : 'مهمة جديدة'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">العنوان *</label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="مثال: متابعة دفعة الحجز"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">الوصف</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="تفاصيل المهمة..."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">تاريخ الاستحقاق</label>
                <input
                  type="date"
                  value={formData.dueDate}
                  onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">الحالة</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                >
                  <option value="pending">معلقة</option>
                  <option value="in_progress">جاري العمل</option>
                  <option value="completed">مكتملة</option>
                  <option value="cancelled">ملغاة</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">المسؤول</label>
              <select
                value={formData.assignedTo || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    assignedTo: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option key="none" value="">لا يوجد</option>
                {(users || []).map((user: any) => (
                  <option key={user.id} value={user.id}>
                    {user.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">مرتبطة بحجز</label>
              <select
                value={formData.relatedBookingId || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    relatedBookingId: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="">لا يوجد</option>
                {bookings?.map((booking: any) => (
                  <option key={booking.id} value={booking.id}>
                    {booking.bookingCode} - {booking.customer?.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-4 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              {saveMutation.isPending ? 'جاري الحفظ...' : 'حفظ المهمة'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};


