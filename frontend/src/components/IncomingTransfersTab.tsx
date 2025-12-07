import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ArrowRightLeft, CheckCircle, XCircle, Clock, Eye, ArrowRight, MessageSquare, X, AlertCircle, Trash2, Filter } from 'lucide-react';
import dayjs from 'dayjs';
import { useState } from 'react';
import { useIncomingTransfers } from '@/hooks/useDepartmentTransfers';
import {
  reviewDepartmentTransfer as reviewTransfer,
  forwardToAccountant as forwardTransfer,
  returnDepartmentTransfer as returnTransfer,
  cancelDepartmentTransfer as cancelTransfer,
  addTransferComment,
  getTransferComments,
  DepartmentType,
  DepartmentTransfer,
  TransferStatus,
} from '@/lib/departmentTransfer';
import { TransferSourceDetails } from './TransferSourceDetails';
import { useAuthStore } from '@/store/auth';

interface IncomingTransfersTabProps {
  department: DepartmentType;
}

type StatusFilter = TransferStatus | 'all';

export function IncomingTransfersTab({ department }: IncomingTransfersTabProps) {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [selectedTransfer, setSelectedTransfer] = useState<DepartmentTransfer | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [returnReason, setReturnReason] = useState('');
  const [showSourceDetails, setShowSourceDetails] = useState<number | null>(null);
  const [showComments, setShowComments] = useState<number | null>(null);
  const [newComment, setNewComment] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('pending');

  const { data: transfers, isLoading } = useIncomingTransfers(department, statusFilter);

  const reviewMutation = useMutation({
    mutationFn: ({ transferId, status, notes }: { transferId: number; status: 'approved' | 'rejected'; notes?: string }) =>
      reviewTransfer(transferId, status, notes),
    onSuccess: () => {
      toast.success('تمت المراجعة بنجاح');
      queryClient.invalidateQueries({ queryKey: ['department-transfers'] });
      setSelectedTransfer(null);
      setReviewNotes('');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || 'فشلت المراجعة');
    },
  });

  const forwardMutation = useMutation({
    mutationFn: ({ transferId, notes }: { transferId: number; notes?: string }) =>
      forwardTransfer(transferId, undefined, notes),
    onSuccess: () => {
      toast.success('تم إرسال التحويل للمحاسب بنجاح');
      queryClient.invalidateQueries({ queryKey: ['department-transfers'] });
      queryClient.invalidateQueries({ queryKey: ['accountant-transfers'] });
      setSelectedTransfer(null);
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || 'فشل الإرسال للمحاسب');
    },
  });

  const returnMutation = useMutation({
    mutationFn: ({ transferId, reason }: { transferId: number; reason: string }) =>
      returnTransfer(transferId, reason),
    onSuccess: () => {
      toast.success('تم إرجاع التحويل بنجاح');
      queryClient.invalidateQueries({ queryKey: ['department-transfers'] });
      setSelectedTransfer(null);
      setReturnReason('');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || 'فشل الإرجاع');
    },
  });

  const cancelMutation = useMutation({
    mutationFn: ({ transferId, reason }: { transferId: number; reason: string }) =>
      cancelTransfer(transferId, reason),
    onSuccess: () => {
      toast.success('تم إلغاء التحويل بنجاح');
      queryClient.invalidateQueries({ queryKey: ['department-transfers'] });
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || 'فشل الإلغاء');
    },
  });

  const commentMutation = useMutation({
    mutationFn: ({ transferId, comment }: { transferId: number; comment: string }) =>
      addTransferComment(transferId, comment),
    onSuccess: () => {
      toast.success('تم إضافة التعليق بنجاح');
      queryClient.invalidateQueries({ queryKey: ['transfer-comments'] });
      setNewComment('');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || 'فشل إضافة التعليق');
    },
  });

  const { data: comments } = useQuery({
    queryKey: ['transfer-comments', showComments],
    queryFn: () => getTransferComments(showComments!),
    enabled: !!showComments,
  });

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { label: string; className: string; icon: any }> = {
      pending: { label: 'قيد الانتظار', className: 'bg-yellow-100 text-yellow-700', icon: Clock },
      approved: { label: 'موافق عليه', className: 'bg-green-100 text-green-700', icon: CheckCircle },
      rejected: { label: 'مرفوض', className: 'bg-red-100 text-red-700', icon: XCircle },
      forwarded_to_accountant: { label: 'تم الإرسال للمحاسب', className: 'bg-blue-100 text-blue-700', icon: ArrowRight },
      cancelled: { label: 'ملغي', className: 'bg-gray-100 text-gray-700', icon: X },
    };
    return badges[status] || badges.pending;
  };

  const statusFilters: { value: StatusFilter; label: string; icon: any; color: string }[] = [
    { value: 'all', label: 'الكل', icon: Filter, color: 'gray' },
    { value: 'pending', label: 'قيد الانتظار', icon: Clock, color: 'yellow' },
    { value: 'approved', label: 'موافق عليه', icon: CheckCircle, color: 'green' },
    { value: 'rejected', label: 'مرفوض', icon: XCircle, color: 'red' },
    { value: 'cancelled', label: 'ملغي', icon: X, color: 'gray' },
  ];

  if (isLoading) {
    return (
      <div className="text-center py-20">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* فلتر الحالة */}
      <div className="flex flex-wrap gap-2 p-3 bg-gray-50 rounded-lg">
        {statusFilters.map((filter) => {
          const FilterIcon = filter.icon;
          const isActive = statusFilter === filter.value;
          return (
            <button
              key={filter.value}
              onClick={() => setStatusFilter(filter.value)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors ${isActive
                ? `bg-${filter.color}-100 text-${filter.color}-700 ring-2 ring-${filter.color}-300`
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                }`}
              style={isActive ? {
                backgroundColor: filter.color === 'yellow' ? '#fef9c3' :
                  filter.color === 'green' ? '#dcfce7' :
                    filter.color === 'red' ? '#fee2e2' : '#f3f4f6',
                color: filter.color === 'yellow' ? '#a16207' :
                  filter.color === 'green' ? '#15803d' :
                    filter.color === 'red' ? '#b91c1c' : '#374151'
              } : {}}
            >
              <FilterIcon className="w-4 h-4" />
              {filter.label}
            </button>
          );
        })}
      </div>

      {(!transfers || transfers.length === 0) ? (
        <div className="text-center py-20">
          <ArrowRightLeft className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">لا توجد تحويلات {statusFilter !== 'all' ? getStatusBadge(statusFilter as string).label : ''}</p>
        </div>
      ) : (
        transfers.map((transfer) => {
          const statusBadge = getStatusBadge(transfer.status);
          const StatusIcon = statusBadge.icon;

          return (
            <div key={transfer.id} className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <div className={`px-3 py-1 rounded-full flex items-center gap-2 ${statusBadge.className}`}>
                      <StatusIcon className="w-4 h-4" />
                      <span className="text-sm font-medium">{statusBadge.label}</span>
                    </div>
                    {transfer.sourceCode && (
                      <span className="text-sm text-gray-500">كود: {transfer.sourceCode}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {transfer.customerName || 'عميل غير محدد'}
                    </h3>
                    {transfer.priority === 'urgent' && (
                      <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded-full flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        عاجل
                      </span>
                    )}
                    {transfer.priority === 'low' && (
                      <span className="px-2 py-0.5 bg-gray-100 text-gray-700 text-xs rounded-full">
                        منخفض
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{transfer.transferReason}</p>
                  {transfer.notes && (
                    <p className="text-sm text-gray-500 bg-gray-50 p-2 rounded mt-2">{transfer.notes}</p>
                  )}

                  {/* عرض سبب الرفض إذا تم الرفض */}
                  {transfer.status === 'rejected' && (transfer.returnReason || transfer.reviewNotes) && (
                    <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                      <div className="flex items-center gap-2 text-red-700 font-medium mb-1">
                        <XCircle className="w-4 h-4" />
                        <span>سبب الرفض:</span>
                      </div>
                      <p className="text-sm text-red-600">{transfer.returnReason || transfer.reviewNotes}</p>
                      {transfer.returnedByUser && (
                        <p className="text-xs text-red-500 mt-2">
                          بواسطة: {transfer.returnedByUser.name} • {transfer.returnedAt && dayjs(transfer.returnedAt).format('YYYY-MM-DD HH:mm')}
                        </p>
                      )}
                      {transfer.reviewedByUser && !transfer.returnedByUser && (
                        <p className="text-xs text-red-500 mt-2">
                          بواسطة: {transfer.reviewedByUser.name} • {transfer.reviewedAt && dayjs(transfer.reviewedAt).format('YYYY-MM-DD HH:mm')}
                        </p>
                      )}
                    </div>
                  )}

                  {/* عرض سبب الإلغاء إذا تم الإلغاء */}
                  {transfer.status === 'cancelled' && transfer.cancellationReason && (
                    <div className="mt-3 p-3 bg-gray-100 border border-gray-300 rounded-lg">
                      <div className="flex items-center gap-2 text-gray-700 font-medium mb-1">
                        <X className="w-4 h-4" />
                        <span>سبب الإلغاء:</span>
                      </div>
                      <p className="text-sm text-gray-600">{transfer.cancellationReason}</p>
                      {transfer.cancelledByUser && (
                        <p className="text-xs text-gray-500 mt-2">
                          بواسطة: {transfer.cancelledByUser.name} • {transfer.cancelledAt && dayjs(transfer.cancelledAt).format('YYYY-MM-DD HH:mm')}
                        </p>
                      )}
                    </div>
                  )}

                  {/* عرض ملاحظات المراجعة في حالة الموافقة */}
                  {transfer.status === 'approved' && transfer.reviewNotes && (
                    <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                      <div className="flex items-center gap-2 text-green-700 font-medium mb-1">
                        <CheckCircle className="w-4 h-4" />
                        <span>ملاحظات المراجعة:</span>
                      </div>
                      <p className="text-sm text-green-600">{transfer.reviewNotes}</p>
                      {transfer.reviewedByUser && (
                        <p className="text-xs text-green-500 mt-2">
                          بواسطة: {transfer.reviewedByUser.name} • {transfer.reviewedAt && dayjs(transfer.reviewedAt).format('YYYY-MM-DD HH:mm')}
                        </p>
                      )}
                    </div>
                  )}

                  {transfer.deadline && (
                    <div className="flex items-center gap-2 mt-2 text-sm">
                      <Clock className="w-4 h-4 text-orange-500" />
                      <span className="text-gray-600">موعد نهائي:</span>
                      <span className={`font-medium ${dayjs(transfer.deadline).isBefore(dayjs()) ? 'text-red-600' : 'text-orange-600'
                        }`}>
                        {dayjs(transfer.deadline).format('YYYY-MM-DD HH:mm')}
                      </span>
                    </div>
                  )}
                  {showSourceDetails === transfer.id && (
                    <div className="mt-4">
                      <TransferSourceDetails transfer={transfer} />
                    </div>
                  )}
                  {showComments === transfer.id && (
                    <div className="mt-4 border-t pt-4">
                      <div className="space-y-3">
                        {comments?.map((comment: any) => (
                          <div key={comment.id} className="bg-gray-50 rounded-lg p-3">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-sm font-medium">{comment.user?.name || 'مستخدم'}</span>
                              <span className="text-xs text-gray-500">{dayjs(comment.createdAt).format('YYYY-MM-DD HH:mm')}</span>
                            </div>
                            <p className="text-sm text-gray-700">{comment.comment}</p>
                          </div>
                        ))}
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            placeholder="اكتب تعليق... (استخدم @mention للمستخدمين)"
                            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                            onKeyPress={(e) => {
                              if (e.key === 'Enter' && newComment.trim()) {
                                commentMutation.mutate({ transferId: transfer.id, comment: newComment });
                              }
                            }}
                          />
                          <button
                            onClick={() => {
                              if (newComment.trim()) {
                                commentMutation.mutate({ transferId: transfer.id, comment: newComment });
                              }
                            }}
                            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm"
                          >
                            إرسال
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                <div className="text-left">
                  <div className="text-2xl font-bold text-primary-600 mb-1">
                    {transfer.amount.toLocaleString()} {transfer.currency}
                  </div>
                  <div className="text-xs text-gray-500">
                    {dayjs(transfer.createdAt).format('YYYY-MM-DD HH:mm')}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                <div className="text-sm text-gray-500">
                  من: <span className="font-medium text-gray-700">{getDepartmentLabel(transfer.sourceDepartment)}</span>
                  {transfer.createdByUser && (
                    <> • بواسطة: <span className="font-medium">{transfer.createdByUser.name}</span></>
                  )}
                </div>
                {transfer.status === 'pending' && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() => setShowSourceDetails(showSourceDetails === transfer.id ? null : transfer.id)}
                      className="px-3 py-1.5 text-xs bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors flex items-center gap-1"
                    >
                      <Eye className="w-3 h-3" />
                      {showSourceDetails === transfer.id ? 'إخفاء' : 'تفاصيل الحجز'}
                    </button>
                    <button
                      onClick={() => setShowComments(showComments === transfer.id ? null : transfer.id)}
                      className="px-3 py-1.5 text-xs bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors flex items-center gap-1"
                    >
                      <MessageSquare className="w-3 h-3" />
                      تعليقات
                    </button>
                    {transfer.createdBy === user?.id && (
                      <button
                        onClick={() => {
                          const reason = prompt('يرجى كتابة سبب الإلغاء:');
                          if (reason && reason.trim()) {
                            cancelMutation.mutate({ transferId: transfer.id, reason });
                          }
                        }}
                        className="px-3 py-1.5 text-xs border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-1"
                      >
                        <X className="w-3 h-3" />
                        إلغاء
                      </button>
                    )}
                    <button
                      onClick={() => {
                        if (window.confirm('هل أنت متأكد من رفض هذا التحويل؟')) {
                          const reason = prompt('يرجى كتابة سبب الرفض:');
                          if (reason) {
                            returnMutation.mutate({ transferId: transfer.id, reason });
                          }
                        }
                      }}
                      className="px-3 py-1.5 text-xs border border-red-300 text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                    >
                      رفض
                    </button>
                    <button
                      onClick={() => setSelectedTransfer(transfer)}
                      className="px-3 py-1.5 text-xs bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-1"
                    >
                      <Eye className="w-3 h-3" />
                      مراجعة
                    </button>
                  </div>
                )}
                {transfer.status === 'approved' && !transfer.forwardedToAccountant && (
                  <button
                    onClick={() => {
                      if (window.confirm('هل تريد إرسال هذا التحويل للمحاسب؟')) {
                        forwardMutation.mutate({ transferId: transfer.id });
                      }
                    }}
                    className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
                  >
                    <ArrowRight className="w-4 h-4" />
                    إرسال للمحاسب
                  </button>
                )}
              </div>
            </div>
          );
        })
      )}

      {/* Review Modal */}
      {selectedTransfer && selectedTransfer.status === 'pending' && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6">
            <h3 className="text-xl font-bold mb-4">مراجعة التحويل</h3>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">ملاحظات المراجعة</label>
                <textarea
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none resize-none"
                  rows={3}
                  placeholder="اكتب ملاحظاتك هنا..."
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => {
                  setSelectedTransfer(null);
                  setReviewNotes('');
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                إلغاء
              </button>
              <button
                onClick={() => {
                  reviewMutation.mutate({
                    transferId: selectedTransfer.id,
                    status: 'rejected',
                    notes: reviewNotes,
                  });
                }}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                رفض
              </button>
              <button
                onClick={() => {
                  reviewMutation.mutate({
                    transferId: selectedTransfer.id,
                    status: 'approved',
                    notes: reviewNotes,
                  });
                }}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                موافقة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function getDepartmentLabel(department: DepartmentType): string {
  const labels: Record<DepartmentType, string> = {
    bookings: 'إدارة حجوزات العملاء',
    hotels: 'إدارة الغرف',
    flights: 'إدارة الطيران',
    buses: 'إدارة الحافلات',
    internal_trips: 'إدارة الرحلات الداخلية',
    pilgrimage: 'إدارة الحج والعمرة والتأشيرات',
    sales: 'إدارة المبيعات',
    b2b: 'إدارة الشركات B2B',
    accountant: 'المحاسب',
  };
  return labels[department] || department;
}

