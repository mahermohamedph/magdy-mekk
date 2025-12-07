import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import {
  Calendar,
  Clock,
  Phone,
  Mail,
  MessageSquare,
  Users,
  CheckCircle,
  XCircle,
  AlertCircle,
  Edit,
  Trash2,
  PlayCircle,
} from 'lucide-react';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/ar';
import toast from 'react-hot-toast';

dayjs.extend(relativeTime);
dayjs.locale('ar');

interface FollowUpsListProps {
  leadId?: number;
  userId?: number;
  status?: 'pending' | 'completed' | 'overdue' | 'all';
  showCompact?: boolean;
}

export const FollowUpsList = ({ leadId, userId, status = 'all', showCompact = false }: FollowUpsListProps) => {
  const queryClient = useQueryClient();
  const [showCompleteModal, setShowCompleteModal] = useState<any>(null);

  const { data: followUpsData, isLoading } = useQuery({
    queryKey: ['follow-ups', leadId, userId, status],
    queryFn: async () => {
      const params: any = {};
      if (leadId) params.leadId = leadId;
      if (userId) params.assignedTo = userId;
      if (status !== 'all') params.status = status;

      const response = await api.get('/leads/follow-ups', { params });
      return response.data.data || [];
    },
    refetchInterval: 60000, // Refresh every minute
  });

  const completeFollowUpMutation = useMutation({
    mutationFn: async ({ id, outcome }: any) => {
      const response = await api.put(`/leads/follow-ups/${id}/complete`, { outcome });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['follow-ups'] });
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast.success('✅ تم إتمام المتابعة بنجاح!');
      setShowCompleteModal(null);
    },
    onError: () => {
      toast.error('فشل إتمام المتابعة');
    },
  });

  const deleteFollowUpMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/leads/follow-ups/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['follow-ups'] });
      toast.success('تم حذف المتابعة');
    },
    onError: () => {
      toast.error('فشل حذف المتابعة');
    },
  });

  const getFollowUpIcon = (type: string) => {
    switch (type) {
      case 'call':
        return <Phone className="w-5 h-5 text-blue-500" />;
      case 'whatsapp':
        return <MessageSquare className="w-5 h-5 text-green-500" />;
      case 'email':
        return <Mail className="w-5 h-5 text-purple-500" />;
      case 'meeting':
        return <Users className="w-5 h-5 text-orange-500" />;
      default:
        return <Calendar className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusBadge = (followUp: any) => {
    const now = dayjs();
    const scheduledDateTime = dayjs(`${followUp.scheduledDate} ${followUp.scheduledTime || '00:00'}`);

    if (followUp.status === 'completed') {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-bold">
          <CheckCircle className="w-3 h-3" />
          مكتملة
        </span>
      );
    }

    if (followUp.status === 'cancelled') {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 bg-gray-100 text-gray-800 rounded-full text-xs font-bold">
          <XCircle className="w-3 h-3" />
          ملغية
        </span>
      );
    }

    if (scheduledDateTime.isBefore(now)) {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 bg-red-100 text-red-800 rounded-full text-xs font-bold animate-pulse">
          <AlertCircle className="w-3 h-3" />
          متأخرة!
        </span>
      );
    }

    const hoursUntil = scheduledDateTime.diff(now, 'hour');
    if (hoursUntil <= 2) {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-xs font-bold">
          <Clock className="w-3 h-3" />
          قريبة جداً
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-bold">
        <Clock className="w-3 h-3" />
        معلقة
      </span>
    );
  };

  const followUps = followUpsData || [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
          <p className="text-sm text-gray-600">جاري تحميل المتابعات...</p>
        </div>
      </div>
    );
  }

  if (followUps.length === 0) {
    return (
      <div className="bg-gray-50 p-8 rounded-xl text-center">
        <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
        <p className="text-gray-600">لا توجد متابعات مجدولة</p>
      </div>
    );
  }

  if (showCompact) {
    return (
      <div className="space-y-2">
        {followUps.slice(0, 5).map((followUp: any) => (
          <div
            key={followUp.id}
            className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <div className="flex items-center gap-3">
              {getFollowUpIcon(followUp.type)}
              <div>
                <p className="font-medium text-sm">
                  {dayjs(followUp.scheduledDate).format('DD/MM/YYYY')} - {followUp.scheduledTime}
                </p>
                <p className="text-xs text-gray-500">{followUp.description || 'متابعة'}</p>
              </div>
            </div>
            {getStatusBadge(followUp)}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {followUps.map((followUp: any) => {
        const scheduledDateTime = dayjs(`${followUp.scheduledDate} ${followUp.scheduledTime || '00:00'}`);
        const isOverdue = scheduledDateTime.isBefore(dayjs()) && followUp.status === 'pending';

        return (
          <div
            key={followUp.id}
            className={`bg-white rounded-xl shadow-md p-5 border-r-4 transition-all hover:shadow-lg ${
              isOverdue
                ? 'border-red-400 bg-red-50'
                : followUp.status === 'completed'
                ? 'border-green-400 bg-green-50'
                : 'border-blue-400'
            }`}
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-start gap-3">
                <div className="mt-1">{getFollowUpIcon(followUp.type)}</div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-bold text-lg">
                      {followUp.type === 'call'
                        ? '📞 مكالمة'
                        : followUp.type === 'whatsapp'
                        ? '💬 واتساب'
                        : followUp.type === 'email'
                        ? '✉️ بريد'
                        : '🤝 اجتماع'}
                    </h3>
                    {getStatusBadge(followUp)}
                  </div>
                  <p className="text-sm text-gray-600 mb-2">
                    {followUp.lead?.name || 'عميل محتمل'}
                  </p>
                  <div className="flex items-center gap-4 text-sm text-gray-600">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {scheduledDateTime.format('dddd, DD MMMM YYYY')}
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {followUp.scheduledTime}
                    </div>
                    {followUp.assignedUser && (
                      <div className="flex items-center gap-1">
                        <Users className="w-4 h-4" />
                        {followUp.assignedUser.name}
                      </div>
                    )}
                  </div>
                  {followUp.description && (
                    <p className="text-sm text-gray-700 mt-2 bg-white p-3 rounded-lg">
                      {followUp.description}
                    </p>
                  )}
                </div>
              </div>

              {followUp.status === 'pending' && (
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowCompleteModal(followUp)}
                    className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                    title="إتمام المتابعة"
                  >
                    <CheckCircle className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => {
                      if (window.confirm('حذف هذه المتابعة؟')) {
                        deleteFollowUpMutation.mutate(followUp.id);
                      }
                    }}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="حذف"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>

            {followUp.status === 'completed' && followUp.outcome && (
              <div className="bg-green-100 border-l-4 border-green-500 p-3 rounded-lg">
                <p className="text-sm font-bold text-green-800 mb-1">النتيجة:</p>
                <p className="text-sm text-green-700">{followUp.outcome}</p>
                <p className="text-xs text-green-600 mt-1">
                  أُتمت بواسطة {followUp.completedByUser?.name} - {dayjs(followUp.completedAt).fromNow()}
                </p>
              </div>
            )}
          </div>
        );
      })}

      {/* Complete Follow-up Modal */}
      {showCompleteModal && (
        <CompleteFollowUpModal
          followUp={showCompleteModal}
          onClose={() => setShowCompleteModal(null)}
          onComplete={(outcome: string) => {
            completeFollowUpMutation.mutate({ id: showCompleteModal.id, outcome });
          }}
        />
      )}
    </div>
  );
};

// Complete Follow-up Modal
const CompleteFollowUpModal = ({ followUp, onClose, onComplete }: any) => {
  const [outcome, setOutcome] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onComplete(outcome);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
        <div className="bg-gradient-to-r from-green-600 to-green-700 text-white px-6 py-4 rounded-t-2xl">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <CheckCircle className="w-6 h-6" />
            إتمام المتابعة
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">
              ما هي نتيجة المتابعة؟ <span className="text-red-500">*</span>
            </label>
            <textarea
              required
              rows={4}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              placeholder="مثال: تم التواصل مع العميل وأبدى اهتمامه بالعرض، سيتم التأكيد خلال يومين..."
            />
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              className="flex-1 bg-green-600 text-white py-3 rounded-xl hover:bg-green-700 font-bold"
            >
              تأكيد الإتمام
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-xl hover:bg-gray-300 font-bold"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

