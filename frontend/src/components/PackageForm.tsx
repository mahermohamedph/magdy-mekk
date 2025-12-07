import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { X } from 'lucide-react';

interface PackageFormProps {
  packageData?: any;
  onClose: () => void;
}

export const PackageForm = ({ packageData, onClose }: PackageFormProps) => {
  const queryClient = useQueryClient();
  const isEdit = !!packageData;

  const [formData, setFormData] = useState({
    title: '',
    city: '',
    nights: 1,
    basePricePerPerson: 0,
    hotelId: undefined as number | undefined,
    includes: '',
    excludes: '',
    isActive: true,
  });

  useEffect(() => {
    if (packageData) {
      const pkg = packageData.package;
      setFormData({
        title: pkg.title,
        city: pkg.city,
        nights: pkg.nights,
        basePricePerPerson: pkg.basePricePerPerson,
        hotelId: pkg.hotelId,
        includes: pkg.includes || '',
        excludes: pkg.excludes || '',
        isActive: pkg.isActive,
      });
    }
  }, [packageData]);

  const { data: hotels } = useQuery({
    queryKey: ['hotels'],
    queryFn: async () => {
      const response = await api.get('/hotels');
      return response.data.data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (isEdit) {
        return await api.put(`/packages/${packageData.package.id}`, data);
      }
      return await api.post('/packages', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['packages'] });
      toast.success(isEdit ? 'تم تحديث الباكيدج بنجاح' : 'تم إنشاء الباكيدج بنجاح');
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل حفظ الباكيدج');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      toast.error('يجب إدخال عنوان الباكيدج');
      return;
    }
    if (!formData.city.trim()) {
      toast.error('يجب إدخال المدينة');
      return;
    }
    if (formData.basePricePerPerson <= 0) {
      toast.error('يجب إدخال سعر صحيح');
      return;
    }

    saveMutation.mutate(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold">
            {isEdit ? 'تعديل الباكيدج' : 'باكيدج جديد'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">
                عنوان الباكيدج *
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                placeholder="مثال: رحلة شرم الشيخ 3 أيام"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">المدينة *</label>
              <input
                type="text"
                required
                value={formData.city}
                onChange={(e) =>
                  setFormData({ ...formData, city: e.target.value })
                }
                placeholder="مثال: شرم الشيخ"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                عدد الليالي *
              </label>
              <input
                type="number"
                required
                min="1"
                value={formData.nights}
                onChange={(e) =>
                  setFormData({ ...formData, nights: Number(e.target.value) })
                }
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                السعر للفرد (جنيه) *
              </label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={formData.basePricePerPerson}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    basePricePerPerson: Number(e.target.value),
                  })
                }
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">الفندق</label>
              <select
                value={formData.hotelId || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    hotelId: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="">اختر فندق</option>
                {hotels?.map((h: any) => (
                  <option key={h.hotel.id} value={h.hotel.id}>
                    {h.hotel.name} - {h.hotel.city}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">
                ما يشمله الباكيدج
              </label>
              <textarea
                value={formData.includes}
                onChange={(e) =>
                  setFormData({ ...formData, includes: e.target.value })
                }
                rows={3}
                placeholder="مثال: إقامة + إفطار + عشاء + رحلة بحرية"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">
                ما لا يشمله الباكيدج
              </label>
              <textarea
                value={formData.excludes}
                onChange={(e) =>
                  setFormData({ ...formData, excludes: e.target.value })
                }
                rows={3}
                placeholder="مثال: تذاكر الطيران + المشروبات"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={(e) =>
                    setFormData({ ...formData, isActive: e.target.checked })
                  }
                  className="w-4 h-4 text-primary-600 rounded focus:ring-primary-500"
                />
                <span className="text-sm font-medium">الباكيدج نشط</span>
              </label>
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
              {saveMutation.isPending ? 'جاري الحفظ...' : 'حفظ الباكيدج'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};



