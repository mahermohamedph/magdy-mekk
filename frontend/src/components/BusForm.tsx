import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { X } from 'lucide-react';

interface BusFormProps {
  busData?: any;
  onClose: () => void;
}

export const BusForm = ({ busData, onClose }: BusFormProps) => {
  const queryClient = useQueryClient();
  const isEdit = !!busData;

  const [formData, setFormData] = useState({
    name: '',
    plateNo: '',
    capacity: 50,
    defaultPricePerSeat: 100,
    defaultCostPerSeat: 0,
    ownerPartnerId: undefined as number | undefined,
    notes: '',
  });

  useEffect(() => {
    if (busData) {
      setFormData({
        name: busData.name,
        plateNo: busData.plateNo || '',
        capacity: busData.capacity,
        defaultPricePerSeat: busData.defaultPricePerSeat,
        defaultCostPerSeat: busData.defaultCostPerSeat || 0,
        ownerPartnerId: busData.ownerPartnerId,
        notes: busData.notes || '',
      });
    }
  }, [busData]);

  const { data: partners } = useQuery({
    queryKey: ['bus-partners'],
    queryFn: async () => {
      const response = await api.get('/bus-financials/partners', { params: { isActive: 1 } });
      return response.data.data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (isEdit) {
        return await api.put(`/buses/${busData.id}`, data);
      }
      return await api.post('/buses', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['buses'] });
      toast.success(isEdit ? 'تم تحديث الحافلة بنجاح' : 'تم إنشاء الحافلة بنجاح');
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل حفظ الحافلة');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error('يجب إدخال اسم الحافلة');
      return;
    }
    if (formData.capacity <= 0) {
      toast.error('يجب إدخال سعة صحيحة');
      return;
    }

    saveMutation.mutate(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold">
            {isEdit ? 'تعديل الحافلة' : 'حافلة جديدة'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">اسم الحافلة *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="مثال: باص رحلات 1"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">رقم اللوحة</label>
              <input
                type="text"
                value={formData.plateNo}
                onChange={(e) => setFormData({ ...formData, plateNo: e.target.value })}
                placeholder="أ ب ج 1234"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">السعة *</label>
              <input
                type="number"
                required
                min="1"
                value={formData.capacity}
                onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">سعر المقعد الافتراضي (جنيه)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.defaultPricePerSeat}
                onChange={(e) => setFormData({ ...formData, defaultPricePerSeat: Number(e.target.value) })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">المالك/الشركة (للحافلات الخارجية)</label>
              <select
                value={formData.ownerPartnerId || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    ownerPartnerId: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="">حافلة خاصة بالشركة (ملكنا)</option>
                {partners?.map((p: any) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            {formData.ownerPartnerId && (
              <div>
                <label className="block text-sm font-medium mb-2 text-red-600">تكلفة المقعد علينا (للمورد)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.defaultCostPerSeat}
                  onChange={(e) => setFormData({ ...formData, defaultCostPerSeat: Number(e.target.value) })}
                  className="w-full px-4 py-2 border-2 border-red-100 rounded-lg focus:ring-2 focus:ring-red-500 bg-red-50"
                  placeholder="التكلفة التي ندفعها للشركة"
                />
              </div>
            )}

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
              {saveMutation.isPending ? 'جاري الحفظ...' : 'حفظ الحافلة'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};



