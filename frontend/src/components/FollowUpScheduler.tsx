import { useState } from 'react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import {
  Calendar,
  Clock,
  Phone,
  Mail,
  MessageSquare,
  Users,
  AlertCircle,
  CheckCircle,
  X,
  Plus,
} from 'lucide-react';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';

interface FollowUpSchedulerProps {
  leadId: number;
  leadName: string;
  currentFollowUp?: string;
  onClose: () => void;
}

export const FollowUpScheduler = ({ leadId, leadName, currentFollowUp, onClose }: FollowUpSchedulerProps) => {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    scheduledDate: currentFollowUp || dayjs().add(1, 'day').format('YYYY-MM-DD'),
    scheduledTime: '10:00',
    type: 'call',
    description: '',
    assignedTo: '',
  });

  // Get users for assignment
  const { data: usersData } = useQuery({
    queryKey: ['system-users'],
    queryFn: async () => {
      const response = await api.get('/system/users');
      return response.data.data || [];
    },
  });

  const scheduleFollowUpMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await api.post(`/leads/${leadId}/follow-ups`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: [`lead-${leadId}`] });
      queryClient.invalidateQueries({ queryKey: ['follow-ups-today'] });
      toast.success('✅ تم جدولة المتابعة بنجاح!');
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل جدولة المتابعة');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    scheduleFollowUpMutation.mutate(formData);
  };

  const quickSchedule = (days: number, hour: number = 10) => {
    setFormData({
      ...formData,
      scheduledDate: dayjs().add(days, 'day').format('YYYY-MM-DD'),
      scheduledTime: `${hour.toString().padStart(2, '0')}:00`,
    });
  };

  const followUpTypes = [
    { value: 'call', label: '📞 مكالمة', icon: Phone, color: 'bg-blue-500' },
    { value: 'whatsapp', label: '💬 واتساب', icon: MessageSquare, color: 'bg-green-500' },
    { value: 'email', label: '✉️ بريد', icon: Mail, color: 'bg-purple-500' },
    { value: 'meeting', label: '🤝 اجتماع', icon: Users, color: 'bg-orange-500' },
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-4 rounded-t-2xl flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Calendar className="w-6 h-6" />
              جدولة متابعة
            </h2>
            <p className="text-sm text-blue-100 mt-1">لـ: {leadName}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Quick Schedule Buttons */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-3">
              ⚡ جدولة سريعة
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <button
                type="button"
                onClick={() => quickSchedule(0, 14)}
                className="px-4 py-3 bg-gradient-to-br from-green-500 to-green-600 text-white rounded-xl hover:shadow-lg transition-all font-bold"
              >
                اليوم 2 ظهراً
              </button>
              <button
                type="button"
                onClick={() => quickSchedule(1, 10)}
                className="px-4 py-3 bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-xl hover:shadow-lg transition-all font-bold"
              >
                بكرة 10 صباحاً
              </button>
              <button
                type="button"
                onClick={() => quickSchedule(3, 10)}
                className="px-4 py-3 bg-gradient-to-br from-purple-500 to-purple-600 text-white rounded-xl hover:shadow-lg transition-all font-bold"
              >
                بعد 3 أيام
              </button>
              <button
                type="button"
                onClick={() => quickSchedule(7, 10)}
                className="px-4 py-3 bg-gradient-to-br from-orange-500 to-orange-600 text-white rounded-xl hover:shadow-lg transition-all font-bold"
              >
                بعد أسبوع
              </button>
            </div>
          </div>

          {/* Follow-up Type */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-3">
              نوع المتابعة <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              {followUpTypes.map((type) => {
                const Icon = type.icon;
                return (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, type: type.value })}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      formData.type === type.value
                        ? `${type.color} text-white border-transparent shadow-lg scale-105`
                        : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="w-6 h-6 mx-auto mb-2" />
                    <span className="font-bold text-sm">{type.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                📅 التاريخ <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={formData.scheduledDate}
                onChange={(e) => setFormData({ ...formData, scheduledDate: e.target.value })}
                min={dayjs().format('YYYY-MM-DD')}
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                ⏰ الوقت <span className="text-red-500">*</span>
              </label>
              <input
                type="time"
                required
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={formData.scheduledTime}
                onChange={(e) => setFormData({ ...formData, scheduledTime: e.target.value })}
              />
            </div>
          </div>

          {/* Assign To */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">
              👤 تعيين الموظف (اختياري)
            </label>
            <select
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
              value={formData.assignedTo}
              onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
            >
              <option value="">أنا (الموظف الحالي)</option>
              {usersData?.map((user: any) => (
                <option key={user.id} value={user.id}>
                  {user.name} - {user.email}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-1">
              إذا لم تختر، سيتم التعيين لك تلقائياً
            </p>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">
              📝 التفاصيل / الملاحظات
            </label>
            <textarea
              rows={4}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="مثال: الاتصال بالعميل للتأكيد على العرض وإتمام الحجز..."
            />
          </div>

          {/* Preview */}
          <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
              <div className="flex-1">
                <p className="font-bold text-blue-900 mb-1">معاينة المتابعة:</p>
                <p className="text-sm text-blue-700">
                  • الموعد: {dayjs(formData.scheduledDate).format('dddd, DD MMMM YYYY')} الساعة {formData.scheduledTime}
                </p>
                <p className="text-sm text-blue-700">
                  • النوع: {followUpTypes.find(t => t.value === formData.type)?.label}
                </p>
                <p className="text-sm text-blue-700">
                  • سيتم إرسال تنبيه قبل الموعد بساعة
                </p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={scheduleFollowUpMutation.isPending}
              className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 rounded-xl hover:from-blue-700 hover:to-blue-800 font-bold transition-all transform hover:scale-105 disabled:opacity-50 disabled:transform-none shadow-lg"
            >
              {scheduleFollowUpMutation.isPending ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  جاري الجدولة...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <CheckCircle className="w-5 h-5" />
                  جدولة المتابعة
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={scheduleFollowUpMutation.isPending}
              className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-xl hover:bg-gray-300 font-bold transition-all disabled:opacity-50"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};


