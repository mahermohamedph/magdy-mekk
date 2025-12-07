import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { CompanyAutocomplete } from '@/components/CompanyAutocomplete';
import { Plane, User, Calendar, DollarSign, Save, Receipt, ArrowLeftRight } from 'lucide-react';

/**
 * فورم حجز الطيران B2B
 */
export function FlightBookingForm() {
  const queryClient = useQueryClient();
  
  const [formData, setFormData] = useState({
    companyId: undefined as number | undefined,
    companyName: '',
    customerName: '',
    customerPhone: '',
    passportNumber: '',
    
    // Flight Details
    flightFrom: '',
    flightTo: '',
    departureDate: '',
    returnDate: '',
    isRoundTrip: false,
    airline: '',
    flightNumber: '',
    flightClass: 'economy',
    flightDetails: '',
    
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

  // Create B2B Flight booking mutation
  const createBookingMutation = useMutation({
    mutationFn: async (data: any) => {
      return await api.post('/b2b/flight/bookings', data);
    },
    onSuccess: (response) => {
      const receiptNumber = response.data.data?.receiptNumber;
      queryClient.invalidateQueries({ queryKey: ['b2b-flight-bookings'] });
      toast.success(`تم الحجز بنجاح! رقم الإيصال: ${receiptNumber}`);
      
      // Reset form
      setFormData({
        companyId: undefined,
        companyName: '',
        customerName: '',
        customerPhone: '',
        passportNumber: '',
        flightFrom: '',
        flightTo: '',
        departureDate: '',
        returnDate: '',
        isRoundTrip: false,
        airline: '',
        flightNumber: '',
        flightClass: 'economy',
        flightDetails: '',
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
    
    if (!formData.flightFrom || !formData.flightTo) {
      toast.error('يرجى إدخال مطار المغادرة والوصول');
      return;
    }
    
    if (!formData.departureDate) {
      toast.error('يرجى إدخال تاريخ المغادرة');
      return;
    }
    
    if (formData.isRoundTrip && !formData.returnDate) {
      toast.error('يرجى إدخال تاريخ العودة للرحلة ذهاب وعودة');
      return;
    }
    
    if (formData.sellingPrice <= 0) {
      toast.error('يرجى إدخال سعر البيع');
      return;
    }

    const flightDetails = {
      from: formData.flightFrom,
      to: formData.flightTo,
      departureDate: formData.departureDate,
      returnDate: formData.returnDate || null,
      airline: formData.airline || null,
      flightNumber: formData.flightNumber || null,
      class: formData.flightClass,
    };

    createBookingMutation.mutate({
      companyId: formData.companyId || null,
      companyName: formData.companyName || null,
      customerName: formData.customerName,
      customerPhone: formData.customerPhone || null,
      passportNumber: formData.passportNumber || null,
      flightDetails: JSON.stringify(flightDetails),
      departureDate: formData.departureDate,
      returnDate: formData.returnDate || null,
      isRoundTrip: formData.isRoundTrip ? 1 : 0,
      sellingPrice: formData.sellingPrice,
      paidAmount: formData.paidAmount || 0,
      notes: formData.notes || null,
    });
  };

  const remainingAmount = formData.sellingPrice - formData.paidAmount;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-gradient-to-r from-purple-50 to-purple-100 p-4 rounded-xl border border-purple-200">
        <h2 className="text-xl font-bold text-purple-900 flex items-center gap-2">
          <Plane className="w-6 h-6" />
          حجز الطيران B2B
        </h2>
        <p className="text-sm text-purple-700 mt-1">
          حجز تذاكر طيران للشركات - سيتم إنشاء إيصال تلقائياً
        </p>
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
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  placeholder="اسم العميل كما في الجواز"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    رقم الهاتف
                  </label>
                  <input
                    type="text"
                    value={formData.customerPhone}
                    onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    placeholder="رقم الهاتف"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    رقم الجواز
                  </label>
                  <input
                    type="text"
                    value={formData.passportNumber}
                    onChange={(e) => setFormData({ ...formData, passportNumber: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    placeholder="رقم الجواز"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Flight Details */}
          <div className="bg-white p-6 rounded-xl border shadow-sm">
            <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Plane className="w-5 h-5 text-gray-500" />
              تفاصيل الرحلة
            </h3>
            
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <input
                  type="checkbox"
                  id="roundTrip"
                  checked={formData.isRoundTrip}
                  onChange={(e) => setFormData({ ...formData, isRoundTrip: e.target.checked })}
                  className="w-5 h-5"
                />
                <label htmlFor="roundTrip" className="font-bold text-gray-700">
                  رحلة ذهاب وعودة
                </label>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    من (مطار المغادرة) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.flightFrom}
                    onChange={(e) => setFormData({ ...formData, flightFrom: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    placeholder="مثال: القاهرة (CAI)"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    إلى (مطار الوصول) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.flightTo}
                    onChange={(e) => setFormData({ ...formData, flightTo: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    placeholder="مثال: دبي (DXB)"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    تاريخ المغادرة <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={formData.departureDate}
                    onChange={(e) => setFormData({ ...formData, departureDate: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    required
                  />
                </div>
                {formData.isRoundTrip && (
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      تاريخ العودة <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={formData.returnDate}
                      onChange={(e) => setFormData({ ...formData, returnDate: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                      required={formData.isRoundTrip}
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    شركة الطيران
                  </label>
                  <input
                    type="text"
                    value={formData.airline}
                    onChange={(e) => setFormData({ ...formData, airline: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    placeholder="مثال: مصر للطيران"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    رقم الرحلة
                  </label>
                  <input
                    type="text"
                    value={formData.flightNumber}
                    onChange={(e) => setFormData({ ...formData, flightNumber: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    placeholder="MS 777"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    درجة السفر
                  </label>
                  <select
                    value={formData.flightClass}
                    onChange={(e) => setFormData({ ...formData, flightClass: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="economy">اقتصادية</option>
                    <option value="business">رجال أعمال</option>
                    <option value="first">أولى</option>
                  </select>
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
                  سعر البيع (ج.م) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  value={formData.sellingPrice || ''}
                  onChange={(e) => setFormData({ ...formData, sellingPrice: Number(e.target.value) })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 font-bold text-lg"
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
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  placeholder="0"
                  min="0"
                  step="0.01"
                />
              </div>

              {/* Summary */}
              <div className="p-4 bg-gray-900 text-white rounded-lg">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>سعر البيع:</span>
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
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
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
          className="px-8 py-4 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-xl font-bold text-lg shadow-lg hover:from-purple-700 hover:to-purple-800 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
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

