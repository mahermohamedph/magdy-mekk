import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { CompanyAutocomplete } from '@/components/CompanyAutocomplete';
import { Hotel, User, Calendar, DollarSign, Save, Receipt, ArrowRightLeft } from 'lucide-react';
import dayjs from 'dayjs';

/**
 * فورم حجز الغرف B2B
 * يدعم we_sell (نبيع للشركة) و we_buy (نشتري من الشركة)
 */
export function RoomBookingForm() {
  const queryClient = useQueryClient();
  const [bookingType, setBookingType] = useState<'we_sell' | 'we_buy'>('we_sell');
  
  const [formData, setFormData] = useState({
    companyId: undefined as number | undefined,
    companyName: '',
    customerName: '',
    customerPhone: '',
    
    // Room Details
    hotelName: '',
    roomType: 'Double',
    boardType: 'HB',
    travelDate: dayjs().format('YYYY-MM-DD'),
    nights: 1,
    adults: 2,
    children: 0,
    
    // Financials
    sellingPrice: 0,
    paidAmount: 0,
    notes: '',
  });

  // Fetch companies
  const { data: companies } = useQuery({
    queryKey: ['companies'],
    queryFn: async () => {
      const response = await api.get('/companies');
      return response.data.data || [];
    },
  });

  // Create B2B Room booking mutation
  const createBookingMutation = useMutation({
    mutationFn: async (data: any) => {
      return await api.post('/b2b/room/bookings', data);
    },
    onSuccess: (response) => {
      const receiptNumber = response.data.data?.receiptNumber;
      queryClient.invalidateQueries({ queryKey: ['b2b-room-bookings'] });
      toast.success(`تم الحجز بنجاح! رقم الإيصال: ${receiptNumber}`);
      
      // Reset form
      setFormData({
        companyId: undefined,
        companyName: '',
        customerName: '',
        customerPhone: '',
        hotelName: '',
        roomType: 'Double',
        boardType: 'HB',
        travelDate: dayjs().format('YYYY-MM-DD'),
        nights: 1,
        adults: 2,
        children: 0,
        sellingPrice: 0,
        paidAmount: 0,
        notes: '',
      });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل الحجز');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.companyId && !formData.companyName) {
      toast.error('يرجى اختيار أو إدخال اسم الشركة');
      return;
    }
    
    if (!formData.customerName) {
      toast.error('يرجى إدخال اسم العميل');
      return;
    }
    
    if (!formData.hotelName) {
      toast.error('يرجى إدخال اسم الفندق');
      return;
    }
    
    if (formData.sellingPrice <= 0) {
      toast.error('يرجى إدخال سعر البيع');
      return;
    }

    createBookingMutation.mutate({
      companyId: formData.companyId || null,
      companyName: formData.companyName || null,
      customerName: formData.customerName,
      customerPhone: formData.customerPhone || null,
      bookingType,
      hotelName: formData.hotelName,
      roomType: formData.roomType,
      boardType: formData.boardType,
      travelDate: formData.travelDate,
      nights: formData.nights,
      adults: formData.adults,
      children: formData.children,
      sellingPrice: formData.sellingPrice,
      paidAmount: formData.paidAmount || 0,
      notes: formData.notes || null,
    });
  };

  const remainingAmount = formData.sellingPrice - formData.paidAmount;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-gradient-to-r from-orange-50 to-orange-100 p-4 rounded-xl border border-orange-200">
        <h2 className="text-xl font-bold text-orange-900 flex items-center gap-2">
          <Hotel className="w-6 h-6" />
          حجز الغرف B2B
        </h2>
        <p className="text-sm text-orange-700 mt-1">
          حجز غرف فندقية للشركات - سيتم إنشاء إيصال تلقائياً
        </p>
      </div>

      {/* Booking Type Selector */}
      <div className="bg-white p-4 rounded-xl border shadow-sm">
        <label className="block text-sm font-bold text-gray-700 mb-3">نوع التعامل</label>
        <div className="grid grid-cols-2 gap-3">
          {[
            { value: 'we_sell', label: 'نبيع للشركة', icon: ArrowRightLeft, color: 'green', desc: 'نحن نبيع غرف للشركة' },
            { value: 'we_buy', label: 'نشتري من الشركة', icon: ArrowRightLeft, color: 'blue', desc: 'نحن نشتري غرف من الشركة' },
          ].map((type) => {
            const Icon = type.icon;
            return (
              <button
                key={type.value}
                type="button"
                onClick={() => {
                  setBookingType(type.value as any);
                }}
                className={`p-4 rounded-xl border-2 transition-all text-right ${
                  bookingType === type.value
                    ? `bg-${type.color}-600 text-white border-${type.color}-600 shadow-lg`
                    : 'bg-white border-gray-200 hover:border-gray-300'
                }`}
              >
                <Icon className={`w-6 h-6 mx-auto mb-2 ${bookingType === type.value ? 'text-white' : 'text-gray-600'}`} />
                <p className="font-bold">{type.label}</p>
                <p className={`text-xs mt-1 ${bookingType === type.value ? 'text-white/80' : 'text-gray-500'}`}>
                  {type.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column */}
        <div className="space-y-6">
          {/* Company & Customer */}
          <div className="bg-white p-6 rounded-xl border shadow-sm">
            <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <User className="w-5 h-5 text-gray-500" />
              معلومات الشركة والعميل
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  الشركة / الوكيل <span className="text-red-500">*</span>
                </label>
                <CompanyAutocomplete
                  value={formData.companyId}
                  manualValue={formData.companyName}
                  onChange={(id, name) => {
                    setFormData({
                      ...formData,
                      companyId: id,
                      companyName: name,
                    });
                  }}
                  placeholder="ابحث عن شركة أو اكتب اسم جديد..."
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  اسم العميل (المسافر) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.customerName}
                  onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  placeholder="اسم العميل"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  رقم الهاتف
                </label>
                <input
                  type="text"
                  value={formData.customerPhone}
                  onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  placeholder="رقم الهاتف"
                />
              </div>
            </div>
          </div>

          {/* Room Details */}
          <div className="bg-white p-6 rounded-xl border shadow-sm">
            <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Hotel className="w-5 h-5 text-gray-500" />
              تفاصيل الإقامة
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  اسم الفندق <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.hotelName}
                  onChange={(e) => setFormData({ ...formData, hotelName: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  placeholder="اسم الفندق"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    نوع الغرفة
                  </label>
                  <select
                    value={formData.roomType}
                    onChange={(e) => setFormData({ ...formData, roomType: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="Single">مفردة</option>
                    <option value="Double">مزدوجة</option>
                    <option value="Triple">ثلاثية</option>
                    <option value="Suite">سويت</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    نوع الوجبات
                  </label>
                  <select
                    value={formData.boardType}
                    onChange={(e) => setFormData({ ...formData, boardType: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="BB">إفطار فقط (BB)</option>
                    <option value="HB">نصف بورد (HB)</option>
                    <option value="FB">بورد كامل (FB)</option>
                    <option value="AI">أول إنكلوسيف (AI)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    تاريخ الوصول
                  </label>
                  <input
                    type="date"
                    value={formData.travelDate}
                    onChange={(e) => setFormData({ ...formData, travelDate: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    عدد الليالي
                  </label>
                  <input
                    type="number"
                    value={formData.nights}
                    onChange={(e) => setFormData({ ...formData, nights: Number(e.target.value) })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                    min="1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    عدد البالغين
                  </label>
                  <input
                    type="number"
                    value={formData.adults}
                    onChange={(e) => setFormData({ ...formData, adults: Number(e.target.value) })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                    min="1"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    عدد الأطفال
                  </label>
                  <input
                    type="number"
                    value={formData.children}
                    onChange={(e) => setFormData({ ...formData, children: Number(e.target.value) })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                    min="0"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Financials */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-xl border shadow-sm">
            <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-gray-500" />
              البيانات المالية
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  {bookingType === 'we_sell' ? 'سعر البيع للشركة' : 'سعر الشراء من الشركة'} (ج.م) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  value={formData.sellingPrice || ''}
                  onChange={(e) => setFormData({ ...formData, sellingPrice: Number(e.target.value) })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 font-bold text-lg"
                  placeholder="0"
                  min="0"
                  step="0.01"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  المبلغ المدفوع الآن (ج.م)
                </label>
                <input
                  type="number"
                  value={formData.paidAmount || ''}
                  onChange={(e) => setFormData({ ...formData, paidAmount: Number(e.target.value) })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  placeholder="0"
                  min="0"
                  step="0.01"
                />
              </div>

              {/* Summary */}
              <div className="p-4 bg-gray-900 text-white rounded-lg">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>{bookingType === 'we_sell' ? 'سعر البيع' : 'سعر الشراء'}:</span>
                    <span className="font-bold">{formData.sellingPrice.toLocaleString()} ج.م</span>
                  </div>
                  {formData.paidAmount > 0 && (
                    <>
                      <div className="flex justify-between text-green-400">
                        <span>مدفوع:</span>
                        <span className="font-bold">- {formData.paidAmount.toLocaleString()} ج.م</span>
                      </div>
                      <div className="border-t border-gray-700 my-2"></div>
                      <div className="flex justify-between text-xl">
                        <span>المتبقي:</span>
                        <span className={`font-bold ${remainingAmount > 0 ? 'text-red-400' : 'text-green-400'}`}>
                          {remainingAmount.toLocaleString()} ج.م
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="bg-white p-6 rounded-xl border shadow-sm">
            <label className="block text-sm font-bold text-gray-700 mb-2">
              ملاحظات (اختياري)
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
              rows={3}
              placeholder="أي ملاحظات إضافية..."
            />
          </div>
        </div>
      </div>

      {/* Submit Button */}
      <div className="flex justify-end gap-4">
        <button
          type="submit"
          disabled={createBookingMutation.isPending}
          className="px-8 py-4 bg-gradient-to-r from-orange-600 to-orange-700 text-white rounded-xl font-bold text-lg shadow-lg hover:from-orange-700 hover:to-orange-800 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {createBookingMutation.isPending ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              جاري الحفظ...
            </>
          ) : (
            <>
              <Save className="w-5 h-5" />
              حفظ الحجز وإنشاء الإيصال
            </>
          )}
        </button>
      </div>
    </form>
  );
}

