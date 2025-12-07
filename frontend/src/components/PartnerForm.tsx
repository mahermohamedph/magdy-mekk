import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { X } from 'lucide-react';

interface PartnerFormProps {
  partnerData?: any;
  onClose: () => void;
}

export const PartnerForm = ({ partnerData, onClose }: PartnerFormProps) => {
  const queryClient = useQueryClient();
  const isEdit = !!partnerData;

  const [formData, setFormData] = useState({
    type: 'Supplier',
    name: '',
    phones: '',
    commissionType: 'percent' as 'percent' | 'fixed',
    commissionValue: 0,
    notes: '',
  });

  useEffect(() => {
    if (partnerData) {
      setFormData({
        type: partnerData.type,
        name: partnerData.name,
        phones: partnerData.phones || '',
        commissionType: partnerData.commissionType,
        commissionValue: partnerData.commissionValue,
        notes: partnerData.notes || '',
      });
    }
  }, [partnerData]);

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (isEdit) {
        return await api.put(`/partners/${partnerData.id}`, data);
      }
      return await api.post('/partners', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['partners'] });
      toast.success(isEdit ? 'تم تحديث الشريك بنجاح' : 'تم إنشاء الشريك بنجاح');
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل حفظ الشريك');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      toast.error('يجب إدخال اسم الشريك');
      return;
    }

    saveMutation.mutate(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold">
            {isEdit ? 'تعديل الشريك' : 'شريك جديد'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">نوع الشريك *</label>
              <select
                required
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="Supplier">مورد</option>
                <option value="Channel">قناة تسويق</option>
                <option value="Transport">نقل</option>
                <option value="Hotel">فندق</option>
                <option value="Airline">طيران</option>
                <option value="Agency">وكالة</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">اسم الشريك *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">أرقام الهاتف</label>
              <input
                type="text"
                value={formData.phones}
                onChange={(e) => setFormData({ ...formData, phones: e.target.value })}
                placeholder="0123456789, 0198765432"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">نوع العمولة *</label>
              <select
                required
                value={formData.commissionType}
                onChange={(e) => setFormData({ ...formData, commissionType: e.target.value as any })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="percent">نسبة مئوية (%)</option>
                <option value="fixed">قيمة ثابتة (جنيه)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                قيمة العمولة *
              </label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={formData.commissionValue}
                onChange={(e) => setFormData({ ...formData, commissionValue: Number(e.target.value) })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                {formData.commissionType === 'percent' ? 'النسبة المئوية (%)' : 'المبلغ بالجنيه'}
              </p>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">ملاحظات</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              />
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
              {saveMutation.isPending ? 'جاري الحفظ...' : 'حفظ الشريك'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};



