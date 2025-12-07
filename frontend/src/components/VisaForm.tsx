import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { X } from 'lucide-react';
import dayjs from 'dayjs';

interface VisaFormProps {
  visaData?: any;
  onClose: () => void;
}

export const VisaForm = ({ visaData, onClose }: VisaFormProps) => {
  const queryClient = useQueryClient();
  const isEdit = !!visaData;

  const [formData, setFormData] = useState({
    customerId: '',
    type: 'Umrah' as 'Hajj' | 'Umrah' | 'Tourist',
    passportNo: '',
    issueDate: dayjs().format('YYYY-MM-DD'),
    expiryDate: '',
    status: 'pending' as 'pending' | 'approved' | 'rejected' | 'expired',
    notes: '',
  });

  useEffect(() => {
    if (visaData) {
      setFormData({
        customerId: visaData.customerId?.toString() || '',
        type: visaData.type,
        passportNo: visaData.passportNo || '',
        issueDate: visaData.issueDate ? dayjs(visaData.issueDate).format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
        expiryDate: visaData.expiryDate ? dayjs(visaData.expiryDate).format('YYYY-MM-DD') : '',
        status: visaData.status,
        notes: visaData.notes || '',
      });
    }
  }, [visaData]);

  const { data: customers } = useQuery({
    queryKey: ['customers'],
    queryFn: async () => {
      const response = await api.get('/customers');
      return response.data.data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (isEdit) {
        return await api.put(`/visas/${visaData.id}`, data);
      }
      return await api.post('/visas', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['visas'] });
      toast.success(isEdit ? 'تم تحديث التأشيرة بنجاح' : 'تم إنشاء التأشيرة بنجاح');
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل حفظ التأشيرة');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.customerId) {
      toast.error('يجب اختيار عميل');
      return;
    }
    if (!formData.passportNo.trim()) {
      toast.error('يجب إدخال رقم الجواز');
      return;
    }

    saveMutation.mutate({
      ...formData,
      customerId: Number(formData.customerId),
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold">
            {isEdit ? 'تعديل التأشيرة' : 'تأشيرة جديدة'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">العميل *</label>
              <select
                required
                value={formData.customerId}
                onChange={(e) => setFormData({ ...formData, customerId: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="">اختر عميل</option>
                {customers?.map((customer: any) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name} - {customer.customerCode}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">النوع *</label>
              <select
                required
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="Hajj">حج</option>
                <option value="Umrah">عمرة</option>
                <option value="Tourist">سياحية</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">الحالة *</label>
              <select
                required
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="pending">قيد المعالجة</option>
                <option value="approved">موافق عليها</option>
                <option value="rejected">مرفوضة</option>
                <option value="expired">منتهية</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">رقم الجواز *</label>
              <input
                type="text"
                required
                value={formData.passportNo}
                onChange={(e) => setFormData({ ...formData, passportNo: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">تاريخ الإصدار</label>
              <input
                type="date"
                value={formData.issueDate}
                onChange={(e) => setFormData({ ...formData, issueDate: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">تاريخ الانتهاء</label>
              <input
                type="date"
                value={formData.expiryDate}
                onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              />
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
              {saveMutation.isPending ? 'جاري الحفظ...' : 'حفظ التأشيرة'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};



