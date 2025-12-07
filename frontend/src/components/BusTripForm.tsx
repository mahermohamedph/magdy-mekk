import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { X } from 'lucide-react';

interface BusTripFormProps {
  onClose: () => void;
}

export const BusTripForm = ({ onClose }: BusTripFormProps) => {
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    busId: '' as string,
    routeFrom: '',
    routeTo: '',
    tripDate: '',
    departureTime: '',
    arrivalTime: '',
    notes: '',
    isRecurring: false,
    recurringType: 'weekly' as 'daily' | 'weekly' | 'monthly',
    recurringDays: [] as number[], // 0=Sunday, 1=Monday, etc.
    endDate: '',
    isRoundTrip: false,
    returnTime: '',
  });

  const { data: buses } = useQuery({
    queryKey: ['buses'],
    queryFn: async () => {
      const response = await api.get('/buses');
      return response.data.data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      return await api.post('/buses/trips', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bus-trips'] });
      toast.success('تم إنشاء الرحلة بنجاح');
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل إنشاء الرحلة');
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.busId) {
      toast.error('يجب اختيار حافلة');
      return;
    }
    if (!formData.routeFrom.trim() || !formData.routeTo.trim()) {
      toast.error('يجب إدخال المسار');
      return;
    }
    if (!formData.tripDate) {
      toast.error('يجب إدخال تاريخ الرحلة');
      return;
    }
    if (formData.isRecurring && !formData.endDate) {
      toast.error('يجب إدخال تاريخ انتهاء الرحلات المتكررة');
      return;
    }
    if (formData.isRoundTrip && !formData.returnTime) {
      toast.error('يجب إدخال وقت رحلة العودة');
      return;
    }

    // إنشاء رحلات بناءً على التكرار
    const trips: any[] = [];
    
    if (formData.isRecurring) {
      const startDate = new Date(formData.tripDate);
      const endDate = new Date(formData.endDate);
      const currentDate = new Date(startDate);
      
      while (currentDate <= endDate) {
        const tripDate = currentDate.toISOString().split('T')[0];
        
        // رحلة الذهاب
        trips.push({
          busId: Number(formData.busId),
          routeFrom: formData.routeFrom,
          routeTo: formData.routeTo,
          tripDate,
          departureTime: formData.departureTime,
          arrivalTime: formData.arrivalTime,
          notes: formData.notes + (formData.isRecurring ? ' (متكررة)' : ''),
        });
        
        // رحلة العودة إذا كانت ذهاب وعودة
        if (formData.isRoundTrip && formData.returnTime) {
          trips.push({
            busId: Number(formData.busId),
            routeFrom: formData.routeTo, // العكس
            routeTo: formData.routeFrom,
            tripDate,
            departureTime: formData.returnTime,
            arrivalTime: '',
            notes: formData.notes + ' (عودة)',
          });
        }
        
        // زيادة التاريخ حسب نوع التكرار
        if (formData.recurringType === 'daily') {
          currentDate.setDate(currentDate.getDate() + 1);
        } else if (formData.recurringType === 'weekly') {
          currentDate.setDate(currentDate.getDate() + 7);
        } else if (formData.recurringType === 'monthly') {
          currentDate.setMonth(currentDate.getMonth() + 1);
        }
      }
    } else {
      // رحلة واحدة فقط
      trips.push({
        busId: Number(formData.busId),
        routeFrom: formData.routeFrom,
        routeTo: formData.routeTo,
        tripDate: formData.tripDate,
        departureTime: formData.departureTime,
        arrivalTime: formData.arrivalTime,
        notes: formData.notes,
      });
      
      if (formData.isRoundTrip && formData.returnTime) {
        trips.push({
          busId: Number(formData.busId),
          routeFrom: formData.routeTo,
          routeTo: formData.routeFrom,
          tripDate: formData.tripDate,
          departureTime: formData.returnTime,
          arrivalTime: '',
          notes: formData.notes + ' (عودة)',
        });
      }
    }

    // إنشاء كل الرحلات
    try {
      for (const trip of trips) {
        await api.post('/buses/trips', trip);
      }
      queryClient.invalidateQueries({ queryKey: ['bus-trips'] });
      toast.success(`تم إنشاء ${trips.length} رحلة بنجاح`);
      onClose();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'فشل إنشاء الرحلات');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold">رحلة جديدة</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">الحافلة *</label>
              <select
                required
                value={formData.busId}
                onChange={(e) => setFormData({ ...formData, busId: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="">اختر حافلة</option>
                {buses?.map((bus: any) => (
                  <option key={bus.id} value={bus.id}>
                    {bus.name} ({bus.busCode}) - {bus.capacity} مقعد
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">من *</label>
              <input
                type="text"
                required
                value={formData.routeFrom}
                onChange={(e) => setFormData({ ...formData, routeFrom: e.target.value })}
                placeholder="القاهرة"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">إلى *</label>
              <input
                type="text"
                required
                value={formData.routeTo}
                onChange={(e) => setFormData({ ...formData, routeTo: e.target.value })}
                placeholder="شرم الشيخ"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">تاريخ الرحلة *</label>
              <input
                type="date"
                required
                value={formData.tripDate}
                onChange={(e) => setFormData({ ...formData, tripDate: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">وقت الانطلاق</label>
              <input
                type="time"
                value={formData.departureTime}
                onChange={(e) => setFormData({ ...formData, departureTime: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">وقت الوصول</label>
              <input
                type="time"
                value={formData.arrivalTime}
                onChange={(e) => setFormData({ ...formData, arrivalTime: e.target.value })}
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

            {/* ذهاب وعودة */}
            <div className="md:col-span-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isRoundTrip}
                  onChange={(e) => setFormData({ ...formData, isRoundTrip: e.target.checked })}
                  className="w-5 h-5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="font-medium">رحلة ذهاب وعودة</span>
              </label>
            </div>

            {formData.isRoundTrip && (
              <div>
                <label className="block text-sm font-medium mb-2">وقت رحلة العودة *</label>
                <input
                  type="time"
                  required
                  value={formData.returnTime}
                  onChange={(e) => setFormData({ ...formData, returnTime: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>
            )}

            {/* رحلات متكررة */}
            <div className="md:col-span-2 pt-4 border-t">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isRecurring}
                  onChange={(e) => setFormData({ ...formData, isRecurring: e.target.checked })}
                  className="w-5 h-5 rounded border-gray-300 text-green-600 focus:ring-green-500"
                />
                <span className="font-medium">رحلات متكررة (كل يوم/أسبوع/شهر)</span>
              </label>
            </div>

            {formData.isRecurring && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-2">نوع التكرار *</label>
                  <select
                    value={formData.recurringType}
                    onChange={(e) => setFormData({ ...formData, recurringType: e.target.value as any })}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                  >
                    <option value="daily">يومياً</option>
                    <option value="weekly">أسبوعياً</option>
                    <option value="monthly">شهرياً</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">تاريخ الانتهاء *</label>
                  <input
                    type="date"
                    required
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    min={formData.tripDate}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                </div>

                <div className="md:col-span-2 bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm text-blue-800">
                    <strong>ملاحظة:</strong> سيتم إنشاء رحلات {formData.recurringType === 'daily' ? 'يومية' : formData.recurringType === 'weekly' ? 'أسبوعية' : 'شهرية'} من <strong>{formData.tripDate || '...'}</strong> حتى <strong>{formData.endDate || '...'}</strong>
                    {formData.isRoundTrip && ' مع رحلات عودة لكل رحلة'}
                  </p>
                </div>
              </>
            )}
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
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              {saveMutation.isPending ? 'جاري الحفظ...' : 'حفظ الرحلة'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

