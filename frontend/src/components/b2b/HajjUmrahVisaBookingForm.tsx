import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { CompanyAutocomplete } from '@/components/CompanyAutocomplete';
import { FileText, User, Calendar, DollarSign, Plane, Home, Save, Receipt } from 'lucide-react';
import dayjs from 'dayjs';

/**
 * فورم حجز الحج والعمرة والتأشيرات B2B
 */
export function HajjUmrahVisaBookingForm() {
  const queryClient = useQueryClient();
  const [bookingType, setBookingType] = useState<'hajj' | 'umrah' | 'visa'>('hajj');
  
  const [formData, setFormData] = useState({
    companyId: undefined as number | undefined,
    companyName: '',
    customerName: '',
    customerPhone: '',
    passportNumber: '',
    bookingType: 'hajj' as 'hajj' | 'umrah' | 'visa',
    
    // For Hajj/Umrah
    travelDate: '',
    returnDate: '',
    visaType: '',
    packageDetails: '',
    
    // For Visa
    visaCountry: '',
    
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

  // Create B2B Hajj/Umrah/Visa booking mutation
  const createBookingMutation = useMutation({
    mutationFn: async (data: any) => {
      return await api.post('/b2b/hajj-umrah-visa/bookings', data);
    },
    onSuccess: (response) => {
      const receiptNumber = response.data.data?.receiptNumber;
      queryClient.invalidateQueries({ queryKey: ['b2b-hajj-umrah-visa-bookings'] });
      toast.success(`تم الحجز بنجاح! رقم الإيصال: ${receiptNumber}`);
      
      // Reset form
      setFormData({
        companyId: undefined,
        companyName: '',
        customerName: '',
        customerPhone: '',
        passportNumber: '',
        bookingType: 'hajj',
        travelDate: '',
        returnDate: '',
        visaType: '',
        packageDetails: '',
        visaCountry: '',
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
    
    if (formData.sellingPrice <= 0) {
      toast.error('يرجى إدخال سعر البيع');
      return;
    }

    createBookingMutation.mutate({
      companyId: formData.companyId || null,
      companyName: formData.companyName || null,
      customerName: formData.customerName,
      customerPhone: formData.customerPhone || null,
      passportNumber: formData.passportNumber || null,
      bookingType: formData.bookingType,
      travelDate: formData.travelDate || null,
      returnDate: formData.returnDate || null,
      visaType: formData.visaType || null,
      visaCountry: formData.visaCountry || null,
      packageDetails: formData.packageDetails || null,
      sellingPrice: formData.sellingPrice,
      paidAmount: formData.paidAmount || 0,
      notes: formData.notes || null,
    });
  };

  const remainingAmount = formData.sellingPrice - formData.paidAmount;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-gradient-to-r from-green-50 to-green-100 p-4 rounded-xl border border-green-200">
        <h2 className="text-xl font-bold text-green-900 flex items-center gap-2">
          <FileText className="w-6 h-6" />
          حجز الحج والعمرة والتأشيرات B2B
        </h2>
        <p className="text-sm text-green-700 mt-1">
          حجز خدمات الحج والعمرة والتأشيرات للشركات - سيتم إنشاء إيصال تلقائياً
        </p>
      </div>

      {/* Booking Type Selector */}
      <div className="bg-white p-4 rounded-xl border shadow-sm">
        <label className="block text-sm font-bold text-gray-700 mb-3">نوع الحجز</label>
        <div className="grid grid-cols-3 gap-3">
          {[
            { value: 'hajj', label: '🕋 الحج', icon: Home, color: 'purple' },
            { value: 'umrah', label: '🕌 العمرة', icon: Home, color: 'green' },
            { value: 'visa', label: '✈️ التأشيرات', icon: FileText, color: 'blue' },
          ].map((type) => {
            const Icon = type.icon;
            return (
              <button
                key={type.value}
                type="button"
                onClick={() => {
                  setBookingType(type.value as any);
                  setFormData({ ...formData, bookingType: type.value as any });
                }}
                className={`p-4 rounded-xl border-2 transition-all ${
                  formData.bookingType === type.value
                    ? `bg-${type.color}-600 text-white border-${type.color}-600 shadow-lg`
                    : 'bg-white border-gray-200 hover:border-gray-300'
                }`}
              >
                <Icon className={`w-6 h-6 mx-auto mb-2 ${formData.bookingType === type.value ? 'text-white' : 'text-gray-600'}`} />
                <p className="font-bold">{type.label}</p>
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
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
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
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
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
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    placeholder="رقم الجواز"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Booking Details */}
          <div className="bg-white p-6 rounded-xl border shadow-sm">
            <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-gray-500" />
              تفاصيل الحجز
            </h3>
            
            <div className="space-y-4">
              {formData.bookingType === 'visa' ? (
                <>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      دولة التأشيرة <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.visaCountry}
                      onChange={(e) => setFormData({ ...formData, visaCountry: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                      placeholder="مثال: السعودية، الإمارات..."
                      required
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">
                        تاريخ السفر
                      </label>
                      <input
                        type="date"
                        value={formData.travelDate}
                        onChange={(e) => setFormData({ ...formData, travelDate: e.target.value })}
                        className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">
                        تاريخ العودة
                      </label>
                      <input
                        type="date"
                        value={formData.returnDate}
                        onChange={(e) => setFormData({ ...formData, returnDate: e.target.value })}
                        className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      نوع التأشيرة
                    </label>
                    <select
                      value={formData.visaType}
                      onChange={(e) => setFormData({ ...formData, visaType: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    >
                      <option value="">اختر نوع التأشيرة</option>
                      <option value="tourist">سياحية</option>
                      <option value="business">تجارية</option>
                      <option value="transit">ترانزيت</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      تفاصيل الباكيدج (اختياري)
                    </label>
                    <textarea
                      value={formData.packageDetails}
                      onChange={(e) => setFormData({ ...formData, packageDetails: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                      rows={3}
                      placeholder="تفاصيل الباكيدج، الفندق، البرنامج..."
                    />
                  </div>
                </>
              )}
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
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 font-bold text-lg"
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
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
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
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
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
          className="px-8 py-4 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-xl font-bold text-lg shadow-lg hover:from-green-700 hover:to-green-800 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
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

