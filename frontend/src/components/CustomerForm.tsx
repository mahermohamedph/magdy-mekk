import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { X } from 'lucide-react';

interface CustomerFormProps {
  customer?: any;
  onClose: () => void;
}

export const CustomerForm = ({ customer, onClose }: CustomerFormProps) => {
  const queryClient = useQueryClient();
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const [formData, setFormData] = useState({
    name: '',
    phone1: '',
    phone2: '',
    email: '',
    address: '',
    notes: '',
  });

  useEffect(() => {
    if (customer) {
      setFormData({
        name: customer.name || '',
        phone1: customer.phone1 || '',
        phone2: customer.phone2 || '',
        email: customer.email || '',
        address: customer.address || '',
        notes: customer.notes || '',
      });
    }
  }, [customer]);

  const saveMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      if (customer) {
        await api.put(`/customers/${customer.id}`, data);
      } else {
        await api.post('/customers', data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      toast.success(customer ? 'تم تحديث العميل بنجاح' : 'تم إضافة العميل بنجاح');
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'حدث خطأ');
    },
  });

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Validation
    if (!formData.name.trim()) {
      newErrors.name = 'اسم العميل مطلوب';
    } else if (formData.name.trim().length < 3) {
      newErrors.name = 'اسم العميل يجب أن يكون 3 أحرف على الأقل';
    }

    if (!formData.phone1.trim()) {
      newErrors.phone1 = 'رقم الهاتف الأول مطلوب';
    } else if (!/^01[0-2,5]\d{8}$/.test(formData.phone1.trim())) {
      newErrors.phone1 = 'رقم هاتف مصري غير صحيح (يجب أن يبدأ بـ 01)';
    }

    if (formData.phone2.trim() && !/^01[0-2,5]\d{8}$/.test(formData.phone2.trim())) {
      newErrors.phone2 = 'رقم هاتف مصري غير صحيح';
    }

    if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = 'بريد إلكتروني غير صحيح';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error('يرجى تصحيح الأخطاء في النموذج');
      return;
    }

    saveMutation.mutate(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold">
            {customer ? 'تعديل عميل' : 'إضافة عميل جديد'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Customer Code (Auto-generated, readonly) */}
          {customer && (
            <div>
              <label className="block text-sm font-bold mb-2 text-gray-700">
                كود العميل
              </label>
              <input
                type="text"
                value={customer.customerCode}
                disabled
                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
              />
            </div>
          )}

          {/* Name */}
          <div>
            <label className="block text-sm font-bold mb-2 text-gray-700">
              اسم العميل <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => {
                setFormData({ ...formData, name: e.target.value });
                if (errors.name) setErrors({ ...errors, name: '' });
              }}
              placeholder="محمد أحمد"
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 ${
                errors.name ? 'border-red-500' : 'border-gray-300'
              }`}
            />
            {errors.name && (
              <p className="text-red-500 text-xs mt-1">{errors.name}</p>
            )}
          </div>

          {/* Phone 1 */}
          <div>
            <label className="block text-sm font-bold mb-2 text-gray-700">
              رقم الهاتف الأول <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.phone1}
              onChange={(e) => {
                setFormData({ ...formData, phone1: e.target.value });
                if (errors.phone1) setErrors({ ...errors, phone1: '' });
              }}
              placeholder="01012345678"
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 ${
                errors.phone1 ? 'border-red-500' : 'border-gray-300'
              }`}
            />
            {errors.phone1 && (
              <p className="text-red-500 text-xs mt-1">{errors.phone1}</p>
            )}
          </div>

          {/* Phone 2 */}
          <div>
            <label className="block text-sm font-bold mb-2 text-gray-700">
              رقم الهاتف الثاني
            </label>
            <input
              type="text"
              value={formData.phone2}
              onChange={(e) => {
                setFormData({ ...formData, phone2: e.target.value });
                if (errors.phone2) setErrors({ ...errors, phone2: '' });
              }}
              placeholder="01098765432"
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 ${
                errors.phone2 ? 'border-red-500' : 'border-gray-300'
              }`}
            />
            {errors.phone2 && (
              <p className="text-red-500 text-xs mt-1">{errors.phone2}</p>
            )}
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm font-bold mb-2 text-gray-700">
              البريد الإلكتروني
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => {
                setFormData({ ...formData, email: e.target.value });
                if (errors.email) setErrors({ ...errors, email: '' });
              }}
              placeholder="customer@example.com"
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 ${
                errors.email ? 'border-red-500' : 'border-gray-300'
              }`}
            />
            {errors.email && (
              <p className="text-red-500 text-xs mt-1">{errors.email}</p>
            )}
          </div>

          {/* Address */}
          <div>
            <label className="block text-sm font-bold mb-2 text-gray-700">
              العنوان
            </label>
            <textarea
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="القاهرة، مصر الجديدة، شارع..."
              rows={2}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-bold mb-2 text-gray-700">
              ملاحظات
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="أي ملاحظات إضافية..."
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-4 pt-4 border-t">
            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="flex-1 bg-primary-600 text-white py-3 rounded-lg hover:bg-primary-700 transition-colors font-bold disabled:opacity-50"
            >
              {saveMutation.isPending ? 'جاري الحفظ...' : customer ? 'تحديث' : 'إضافة'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-lg hover:bg-gray-200 transition-colors font-bold"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};


