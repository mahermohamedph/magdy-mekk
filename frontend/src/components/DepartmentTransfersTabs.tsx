import { useState } from 'react';
import { ArrowRightLeft, ArrowDown, ArrowUp, Inbox, Send, X, AlertCircle, Clock } from 'lucide-react';
import { IncomingTransfersTab } from './IncomingTransfersTab';
import { useOutgoingTransfers } from '@/hooks/useDepartmentTransfers';
import { DepartmentType, cancelDepartmentTransfer } from '@/lib/departmentTransfer';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import { useAuthStore } from '@/store/auth';

interface DepartmentTransfersTabsProps {
  department: DepartmentType;
  showOutgoing?: boolean; // اختياري: عرض التحويلات الصادرة
}

/**
 * Component موحد لعرض تابات التحويلات (الواردة والصادرة)
 * يمكن استخدامه في أي صفحة إدارة
 */
export function DepartmentTransfersTabs({ department, showOutgoing = true }: DepartmentTransfersTabsProps) {
  const [activeTab, setActiveTab] = useState<'incoming' | 'outgoing'>('incoming');
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const { data: outgoingTransfers, isLoading: outgoingLoading } = useOutgoingTransfers(department, 'all');

  const cancelMutation = useMutation({
    mutationFn: ({ transferId, reason }: { transferId: number; reason: string }) =>
      cancelDepartmentTransfer(transferId, reason),
    onSuccess: () => {
      toast.success('تم إلغاء التحويل بنجاح');
      queryClient.invalidateQueries({ queryKey: ['department-transfers'] });
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || 'فشل الإلغاء');
    },
  });

  const getDepartmentLabel = (dept: DepartmentType): string => {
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
    return labels[dept] || dept;
  };

  return (
    <div className="space-y-4">
      {/* Tabs Header */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('incoming')}
          className={`px-6 py-3 font-medium flex items-center gap-2 transition-colors ${activeTab === 'incoming'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-500 hover:text-gray-700'
            }`}
        >
          <Inbox className="w-4 h-4" />
          التحويلات الواردة
          {outgoingTransfers && outgoingTransfers.filter((t: any) => t.status === 'pending').length > 0 && (
            <span className="bg-blue-100 text-blue-600 text-xs px-2 py-0.5 rounded-full">
              {outgoingTransfers.filter((t: any) => t.status === 'pending').length}
            </span>
          )}
        </button>
        {showOutgoing && (
          <button
            onClick={() => setActiveTab('outgoing')}
            className={`px-6 py-3 font-medium flex items-center gap-2 transition-colors ${activeTab === 'outgoing'
                ? 'text-green-600 border-b-2 border-green-600'
                : 'text-gray-500 hover:text-gray-700'
              }`}
          >
            <Send className="w-4 h-4" />
            التحويلات الصادرة
            {outgoingTransfers && outgoingTransfers.length > 0 && (
              <span className="bg-green-100 text-green-600 text-xs px-2 py-0.5 rounded-full">
                {outgoingTransfers.length}
              </span>
            )}
          </button>
        )}
      </div>

      {/* Content */}
      <div>
        {activeTab === 'incoming' && <IncomingTransfersTab department={department} />}
        {activeTab === 'outgoing' && showOutgoing && (
          <div className="space-y-4">
            {outgoingLoading ? (
              <div className="text-center py-20">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
              </div>
            ) : !outgoingTransfers || outgoingTransfers.length === 0 ? (
              <div className="text-center py-20">
                <Send className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 text-lg">لا توجد تحويلات صادرة</p>
              </div>
            ) : (
              outgoingTransfers.map((transfer: any) => {
                const statusBadge = getStatusBadge(transfer.status);
                const StatusIcon = statusBadge.icon;

                return (
                  <div key={transfer.id} className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2 flex-wrap">
                          <div className={`px-3 py-1 rounded-full flex items-center gap-2 ${statusBadge.className}`}>
                            <StatusIcon className="w-4 h-4" />
                            <span className="text-sm font-medium">{statusBadge.label}</span>
                          </div>
                          {transfer.priority === 'urgent' && (
                            <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded-full flex items-center gap-1">
                              <AlertCircle className="w-3 h-3" />
                              عاجل
                            </span>
                          )}
                          {transfer.sourceCode && (
                            <span className="text-sm text-gray-500">كود: {transfer.sourceCode}</span>
                          )}
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-1">
                          {transfer.customerName || 'عميل غير محدد'}
                        </h3>
                        <p className="text-sm text-gray-600 mb-2">{transfer.transferReason}</p>
                        {transfer.deadline && (
                          <div className="flex items-center gap-2 mb-2 text-sm">
                            <Clock className="w-4 h-4 text-orange-500" />
                            <span className="text-gray-600">موعد نهائي:</span>
                            <span className={`font-medium ${dayjs(transfer.deadline).isBefore(dayjs()) ? 'text-red-600' : 'text-orange-600'
                              }`}>
                              {dayjs(transfer.deadline).format('YYYY-MM-DD HH:mm')}
                            </span>
                          </div>
                        )}
                        <div className="text-sm text-gray-500 mt-2">
                          إلى: <span className="font-medium text-gray-700">{getDepartmentLabel(transfer.targetDepartment)}</span>
                        </div>
                      </div>
                      <div className="text-left">
                        <div className="text-2xl font-bold text-green-600 mb-1">
                          {transfer.amount.toLocaleString()} {transfer.currency}
                        </div>
                        <div className="text-xs text-gray-500">
                          {dayjs(transfer.createdAt).format('YYYY-MM-DD HH:mm')}
                        </div>
                      </div>
                    </div>

                    {/* عرض سبب الرفض إذا تم الرفض */}
                    {transfer.status === 'rejected' && (transfer.returnReason || transfer.reviewNotes) && (
                      <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                        <div className="flex items-center gap-2 text-red-700 font-medium mb-1">
                          <ArrowUp className="w-4 h-4" />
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
                      <div className="mb-4 p-3 bg-gray-100 border border-gray-300 rounded-lg">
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
                      <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                        <div className="flex items-center gap-2 text-green-700 font-medium mb-1">
                          <ArrowDown className="w-4 h-4" />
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

                    {/* عرض معلومات من قام بالمراجعة أو قبول التحويل */}
                    {(transfer.status === 'approved' || transfer.status === 'forwarded_to_accountant') && transfer.reviewedByUser && !transfer.reviewNotes && (
                      <div className="mb-4 text-sm text-gray-600 flex items-center gap-2">
                        <span>✅ تمت الموافقة بواسطة:</span>
                        <span className="font-medium text-green-700">{transfer.reviewedByUser.name}</span>
                        <span className="text-gray-400">•</span>
                        <span className="text-gray-500">{transfer.reviewedAt && dayjs(transfer.reviewedAt).format('YYYY-MM-DD HH:mm')}</span>
                      </div>
                    )}

                    {transfer.status === 'pending' && transfer.createdBy === user?.id && (
                      <div className="flex items-center justify-end pt-4 border-t border-gray-100">
                        <button
                          onClick={() => {
                            const reason = prompt('يرجى كتابة سبب الإلغاء:');
                            if (reason && reason.trim()) {
                              cancelMutation.mutate({ transferId: transfer.id, reason });
                            }
                          }}
                          className="px-4 py-2 text-sm border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2"
                        >
                          <X className="w-4 h-4" />
                          إلغاء التحويل
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function getStatusBadge(status: string) {
  const badges: Record<string, { label: string; className: string; icon: any }> = {
    pending: { label: 'قيد الانتظار', className: 'bg-yellow-100 text-yellow-700', icon: ArrowRightLeft },
    approved: { label: 'موافق عليه', className: 'bg-green-100 text-green-700', icon: ArrowDown },
    rejected: { label: 'مرفوض', className: 'bg-red-100 text-red-700', icon: ArrowUp },
    forwarded_to_accountant: { label: 'تم الإرسال للمحاسب', className: 'bg-blue-100 text-blue-700', icon: ArrowRightLeft },
  };
  return badges[status] || badges.pending;
}

