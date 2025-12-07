import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { X, ArrowRightLeft, Building2, Hotel, Plane, Bus, Ship, Users, Briefcase, Wallet, AlertCircle, Clock, CheckCircle2 } from 'lucide-react';
import {
  createDepartmentTransfer,
  DepartmentType,
  SourceType,
  CreateDepartmentTransferInput,
} from '@/lib/departmentTransfer';

interface DepartmentTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  sourceDepartment: DepartmentType;
  sourceType: SourceType;
  sourceId: number;
  sourceCode?: string;
  customerName?: string;
  customerId?: number;
  amount: number;
  meta?: Record<string, any>;
}

const DEPARTMENT_OPTIONS: Array<{ value: DepartmentType; label: string; icon: any }> = [
  { value: 'hotels', label: 'إدارة الغرف', icon: Hotel },
  { value: 'flights', label: 'إدارة الطيران', icon: Plane },
  { value: 'buses', label: 'إدارة الحافلات', icon: Bus },
  { value: 'internal_trips', label: 'إدارة الرحلات الداخلية', icon: Ship },
  { value: 'pilgrimage', label: 'إدارة الحج والعمرة والتأشيرات', icon: Users },
  { value: 'sales', label: 'إدارة المبيعات', icon: Briefcase },
  { value: 'b2b', label: 'إدارة الشركات B2B', icon: Building2 },
  { value: 'accountant', label: 'المحاسب', icon: Wallet },
];

export function DepartmentTransferModal({
  isOpen,
  onClose,
  sourceDepartment,
  sourceType,
  sourceId,
  sourceCode,
  customerName,
  customerId,
  amount,
  meta,
}: DepartmentTransferModalProps) {
  const queryClient = useQueryClient();
  const [targetDepartments, setTargetDepartments] = useState<DepartmentType[]>(['hotels']); // دعم متعدد
  const [transferReason, setTransferReason] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<'urgent' | 'normal' | 'low'>('normal');
  const [deadline, setDeadline] = useState('');

  const createMutation = useMutation({
    mutationFn: (data: CreateDepartmentTransferInput) => createDepartmentTransfer(data),
    onSuccess: () => {
      toast.success('تم إرسال التحويل بنجاح');
      queryClient.invalidateQueries({ queryKey: ['department-transfers'] });
      onClose();
      setTransferReason('');
      setNotes('');
    },
    onError: (error: any) => {
      const message = error?.response?.data?.error || 'فشل إرسال التحويل';
      toast.error(message);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferReason.trim()) {
      toast.error('يرجى كتابة سبب التحويل');
      return;
    }

    createMutation.mutate({
      sourceDepartment,
      sourceType,
      sourceId,
      sourceCode,
      customerName,
      customerId,
      targetDepartment: targetDepartments.length === 1 ? targetDepartments[0] : targetDepartments,
      amount,
      transferReason,
      notes: notes.trim() || undefined,
      priority,
      deadline: deadline || undefined,
      meta,
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-primary-100 flex items-center justify-center">
              <ArrowRightLeft className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">تحويل بين الإدارات</h2>
              <p className="text-sm text-gray-500">إرسال طلب لإدارة أخرى للمراجعة</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Source Info */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">معلومات المصدر</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-500">كود الحجز:</span>
                <span className="font-semibold text-gray-900 mr-2">{sourceCode || 'غير متوفر'}</span>
              </div>
              {customerName && (
                <div>
                  <span className="text-gray-500">اسم العميل:</span>
                  <span className="font-semibold text-gray-900 mr-2">{customerName}</span>
                </div>
              )}
              <div className="col-span-2">
                <span className="text-gray-500">المبلغ:</span>
                <span className="font-bold text-primary-600 text-lg mr-2">{amount.toLocaleString()} EGP</span>
              </div>
            </div>
          </div>

          {/* Target Department - Multiple Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              الإدارة المستلمة (يمكن اختيار أكثر من إدارة) <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              {DEPARTMENT_OPTIONS.filter(
                (dept) => dept.value !== sourceDepartment && dept.value !== 'bookings'
              ).map((dept) => {
                const Icon = dept.icon;
                const isSelected = targetDepartments.includes(dept.value);
                return (
                  <button
                    key={dept.value}
                    type="button"
                    onClick={() => {
                      if (isSelected) {
                        setTargetDepartments(targetDepartments.filter(d => d !== dept.value));
                      } else {
                        setTargetDepartments([...targetDepartments, dept.value]);
                      }
                    }}
                    className={`p-4 rounded-lg border-2 transition-all ${
                      isSelected
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                        isSelected ? 'border-primary-600 bg-primary-600' : 'border-gray-300'
                      }`}>
                        {isSelected && <CheckCircle2 className="w-3 h-3 text-white" />}
                      </div>
                      <Icon className={`w-5 h-5 ${isSelected ? 'text-primary-600' : 'text-gray-400'}`} />
                      <span className={`font-medium ${isSelected ? 'text-primary-900' : 'text-gray-700'}`}>
                        {dept.label}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
            {targetDepartments.length === 0 && (
              <p className="text-red-500 text-sm mt-2">يجب اختيار إدارة واحدة على الأقل</p>
            )}
          </div>

          {/* Priority */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              الأولوية
            </label>
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setPriority('urgent')}
                className={`p-3 rounded-lg border-2 transition-all flex items-center gap-2 ${
                  priority === 'urgent'
                    ? 'border-red-500 bg-red-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <AlertCircle className={`w-5 h-5 ${priority === 'urgent' ? 'text-red-600' : 'text-gray-400'}`} />
                <span className={`font-medium ${priority === 'urgent' ? 'text-red-900' : 'text-gray-700'}`}>
                  عاجل
                </span>
              </button>
              <button
                type="button"
                onClick={() => setPriority('normal')}
                className={`p-3 rounded-lg border-2 transition-all flex items-center gap-2 ${
                  priority === 'normal'
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <Clock className={`w-5 h-5 ${priority === 'normal' ? 'text-blue-600' : 'text-gray-400'}`} />
                <span className={`font-medium ${priority === 'normal' ? 'text-blue-900' : 'text-gray-700'}`}>
                  عادي
                </span>
              </button>
              <button
                type="button"
                onClick={() => setPriority('low')}
                className={`p-3 rounded-lg border-2 transition-all flex items-center gap-2 ${
                  priority === 'low'
                    ? 'border-gray-500 bg-gray-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <CheckCircle2 className={`w-5 h-5 ${priority === 'low' ? 'text-gray-600' : 'text-gray-400'}`} />
                <span className={`font-medium ${priority === 'low' ? 'text-gray-900' : 'text-gray-700'}`}>
                  منخفض
                </span>
              </button>
            </div>
          </div>

          {/* Deadline */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              موعد نهائي للمراجعة (اختياري)
            </label>
            <input
              type="datetime-local"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
            />
            <p className="text-xs text-gray-500 mt-1">سيتم إرسال تذكير قبل الموعد النهائي</p>
          </div>

          {/* Transfer Reason */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              سبب التحويل <span className="text-red-500">*</span>
            </label>
            <textarea
              value={transferReason}
              onChange={(e) => setTransferReason(e.target.value)}
              placeholder="مثال: حجز غرفة يحتاج مراجعة من إدارة الغرف..."
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none resize-none"
              rows={3}
              required
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">ملاحظات إضافية (اختياري)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="أي معلومات إضافية..."
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none resize-none"
              rows={2}
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending || !transferReason.trim() || targetDepartments.length === 0}
              className="px-6 py-2.5 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {createMutation.isPending ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  جاري الإرسال...
                </>
              ) : (
                <>
                  <ArrowRightLeft className="w-4 h-4" />
                  إرسال التحويل
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

