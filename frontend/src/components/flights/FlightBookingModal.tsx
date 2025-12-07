import { useState } from 'react';
import { X, Plus, Trash2, User, Plane, DollarSign } from 'lucide-react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import toast from 'react-hot-toast';

interface FlightBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking?: any;
}

export const FlightBookingModal = ({ isOpen, onClose, booking }: FlightBookingModalProps) => {
  const queryClient = useQueryClient();
  const isEdit = !!booking;

  // Form state
  const [formData, setFormData] = useState({
    customerName: booking?.booking?.customerName || '',
    customerPhone: booking?.booking?.customerPhone || '',
    customerEmail: booking?.booking?.customerEmail || '',
    airlineId: booking?.booking?.airlineId || '',
    manualFlightNumber: booking?.booking?.manualFlightNumber || '',
    manualRoute: booking?.booking?.manualRoute || '',
    manualDepartureDate: booking?.booking?.manualDepartureDate || '',
    manualDepartureTime: booking?.booking?.manualDepartureTime || '',
    totalPassengers: booking?.booking?.totalPassengers || 1,

    // Advanced Pricing
    supplierCost: booking?.booking?.supplierCost || 0,
    agentCommission: booking?.booking?.agentCommission || 0,
    sellingPrice: booking?.booking?.sellingPrice || 0,
    profitMargin: 15, // Default 15%

    // Calculated (read-only)
    totalAmount: booking?.booking?.totalAmount || 0,
    netProfit: booking?.booking?.netProfit || 0,

    paidAmount: booking?.booking?.paidAmount || 0,

    // Source Tracking
    bookingSource: booking?.booking?.bookingSource || 'direct',
    bookingChannel: booking?.booking?.bookingChannel || 'website',
    sourceDetails: booking?.booking?.sourceDetails || '',

    isExternalBooking: booking?.booking?.isExternalBooking || false,
    externalAirlineId: booking?.booking?.externalAirlineId || '',
    bookingType: booking?.booking?.bookingType || 'individual',
    notes: booking?.booking?.notes || '',
  });

  const [passengers, setPassengers] = useState<any[]>([]);
  const [activeStep, setActiveStep] = useState(1);

  // Fetch airlines
  const { data: airlinesData } = useQuery({
    queryKey: ['airlines'],
    queryFn: async () => {
      const response = await api.get('/flights/airlines');
      return response.data.data;
    },
  });

  const airlines = airlinesData || [];

  // Create/Update mutation
  const mutation = useMutation({
    mutationFn: async (data: any) => {
      if (isEdit) {
        const response = await api.put(`/flight-bookings/${booking.booking.id}`, data);
        return response.data;
      } else {
        const response = await api.post('/flight-bookings', { ...data, passengers });
        return response.data;
      }
    },
    onSuccess: () => {
      toast.success(isEdit ? 'تم تحديث الحجز بنجاح' : 'تم إنشاء الحجز بنجاح');
      queryClient.invalidateQueries({ queryKey: ['flight-bookings'] });
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'حدث خطأ');
    },
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Customer validation
    if (!formData.customerName.trim()) {
      newErrors.customerName = 'اسم العميل مطلوب';
    } else if (formData.customerName.trim().length < 3) {
      newErrors.customerName = 'اسم العميل يجب أن يكون 3 أحرف على الأقل';
    }

    if (formData.customerPhone.trim() && !/^01[0-2,5]\d{8}$/.test(formData.customerPhone.trim())) {
      newErrors.customerPhone = 'رقم هاتف مصري غير صحيح (يجب أن يبدأ بـ 01)';
    }

    if (formData.customerEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.customerEmail.trim())) {
      newErrors.customerEmail = 'بريد إلكتروني غير صحيح';
    }

    // Flight validation
    if (!formData.airlineId) {
      newErrors.airlineId = 'يرجى اختيار الشركة/الشريك';
    }

    if (!formData.manualRoute.trim()) {
      newErrors.manualRoute = 'خط السير مطلوب';
    }

    if (!formData.manualDepartureDate) {
      newErrors.manualDepartureDate = 'تاريخ السفر مطلوب';
    } else {
      const tripDate = new Date(formData.manualDepartureDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (tripDate < today) {
        newErrors.manualDepartureDate = 'تاريخ السفر يجب أن يكون في المستقبل';
      }
    }

    // Passengers validation
    if (formData.totalPassengers < 1) {
      newErrors.totalPassengers = 'يجب أن يكون عدد الركاب 1 على الأقل';
    } else if (formData.totalPassengers > 50) {
      newErrors.totalPassengers = 'عدد الركاب كبير جداً';
    }

    // Pricing validation
    if (formData.sellingPrice < 0) {
      newErrors.sellingPrice = 'السعر لا يمكن أن يكون سالباً';
    }

    if (formData.paidAmount < 0) {
      newErrors.paidAmount = 'المبلغ المدفوع لا يمكن أن يكون سالباً';
    }

    if (formData.paidAmount > formData.totalAmount) {
      newErrors.paidAmount = 'المبلغ المدفوع لا يمكن أن يكون أكبر من الإجمالي';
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

    mutation.mutate(formData);
  };

  const addPassenger = () => {
    setPassengers([...passengers, {
      firstName: '',
      lastName: '',
      passportNumber: '',
      dateOfBirth: '',
      gender: 'male',
      nationality: 'EG',
    }]);
  };

  const removePassenger = (index: number) => {
    setPassengers(passengers.filter((_, i) => i !== index));
  };

  const updatePassenger = (index: number, field: string, value: any) => {
    const updated = [...passengers];
    updated[index] = { ...updated[index], [field]: value };
    setPassengers(updated);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-6 rounded-t-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Plane className="w-6 h-6" />
              <h2 className="text-2xl font-bold">
                {isEdit ? '✏️ تعديل حجز' : '✈️ حجز طيران جديد'}
              </h2>
            </div>
            <button onClick={onClose} className="text-white hover:bg-white/20 p-2 rounded-lg transition-colors">
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Steps */}
          <div className="mt-4 flex justify-between">
            {['معلومات الحجز', 'بيانات الركاب', 'الدفع'].map((step, index) => (
              <button
                key={index}
                onClick={() => setActiveStep(index + 1)}
                className={`flex-1 py-2 px-4 text-sm font-medium transition-colors ${activeStep === index + 1
                    ? 'bg-white text-blue-600 rounded-lg'
                    : 'text-blue-100 hover:text-white'
                  }`}
              >
                {step}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {/* Step 1: Booking Info */}
          {activeStep === 1 && (
            <div className="space-y-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">📋 معلومات الحجز</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    اسم العميل <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.customerName}
                    onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    رقم الهاتف
                  </label>
                  <input
                    type="tel"
                    value={formData.customerPhone}
                    onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    البريد الإلكتروني
                  </label>
                  <input
                    type="email"
                    value={formData.customerEmail}
                    onChange={(e) => setFormData({ ...formData, customerEmail: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    شركة الطيران <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.airlineId}
                    onChange={(e) => setFormData({ ...formData, airlineId: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">اختر شركة الطيران</option>
                    {airlines.map((airline: any) => (
                      <option key={airline.id} value={airline.id}>
                        {airline.nameAr} ({airline.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    رقم الرحلة
                  </label>
                  <input
                    type="text"
                    value={formData.manualFlightNumber}
                    onChange={(e) => setFormData({ ...formData, manualFlightNumber: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="MS777"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    المسار
                  </label>
                  <input
                    type="text"
                    value={formData.manualRoute}
                    onChange={(e) => setFormData({ ...formData, manualRoute: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="القاهرة - دبي"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    تاريخ المغادرة
                  </label>
                  <input
                    type="date"
                    value={formData.manualDepartureDate}
                    onChange={(e) => setFormData({ ...formData, manualDepartureDate: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    وقت المغادرة
                  </label>
                  <input
                    type="time"
                    value={formData.manualDepartureTime}
                    onChange={(e) => setFormData({ ...formData, manualDepartureTime: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    عدد الركاب <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.totalPassengers}
                    onChange={(e) => setFormData({ ...formData, totalPassengers: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    نوع الحجز
                  </label>
                  <select
                    value={formData.bookingType}
                    onChange={(e) => setFormData({ ...formData, bookingType: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="individual">فردي</option>
                    <option value="group">مجموعة</option>
                    <option value="package">باكدج</option>
                  </select>
                </div>
              </div>

              {/* External Booking */}
              <div className="border-t pt-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.isExternalBooking}
                    onChange={(e) => setFormData({ ...formData, isExternalBooking: e.target.checked })}
                    className="w-4 h-4 text-blue-600"
                  />
                  <span className="text-sm font-medium text-gray-700">
                    🏢 حجز خارجي (عن طريق شركة أخرى)
                  </span>
                </label>

                {formData.isExternalBooking && (
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      الشركة الخارجية
                    </label>
                    <select
                      value={formData.externalAirlineId}
                      onChange={(e) => setFormData({ ...formData, externalAirlineId: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">اختر الشركة</option>
                      {airlines.map((airline: any) => (
                        <option key={airline.id} value={airline.id}>
                          {airline.nameAr}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Financial Info - SMART PRICING */}
              <div className="border-t pt-4">
                <h4 className="text-md font-bold text-gray-900 mb-4">💰 التسعير الذكي</h4>

                {/* Source & Channel */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      مصدر الحجز
                    </label>
                    <select
                      value={formData.bookingSource}
                      onChange={(e) => setFormData({ ...formData, bookingSource: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    >
                      <option value="direct">مباشر</option>
                      <option value="external_agent">وكيل خارجي</option>
                      <option value="package">ضمن باكدج</option>
                      <option value="hotel_booking">مع حجز فندق</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      قناة الحجز
                    </label>
                    <select
                      value={formData.bookingChannel}
                      onChange={(e) => setFormData({ ...formData, bookingChannel: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    >
                      <option value="website">الموقع</option>
                      <option value="phone">هاتف</option>
                      <option value="whatsapp">واتساب</option>
                      <option value="office">المكتب</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      تفاصيل المصدر
                    </label>
                    <input
                      type="text"
                      value={formData.sourceDetails}
                      onChange={(e) => setFormData({ ...formData, sourceDetails: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                      placeholder="مثال: وكيل أحمد"
                    />
                  </div>
                </div>

                {/* Pricing */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      تكلفة الشركة <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.supplierCost}
                      onChange={(e) => {
                        const cost = parseFloat(e.target.value) || 0;
                        const totalCost = (cost * formData.totalPassengers) + formData.agentCommission;
                        const margin = formData.profitMargin / 100;
                        const profit = totalCost * margin;
                        const total = totalCost + profit;
                        const selling = total / formData.totalPassengers;

                        setFormData({
                          ...formData,
                          supplierCost: cost,
                          totalAmount: total,
                          sellingPrice: selling,
                          netProfit: profit,
                        });
                      }}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">سعر الشركة للتذكرة</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      عمولة الوكيل (ج.م)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.agentCommission}
                      onChange={(e) => setFormData({ ...formData, agentCommission: parseFloat(e.target.value) || 0 })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                    <p className="text-xs text-gray-500 mt-1">إن وجدت</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      هامش الربح (%)
                    </label>
                    <input
                      type="number"
                      step="1"
                      value={formData.profitMargin}
                      onChange={(e) => {
                        const margin = parseFloat(e.target.value) || 0;
                        const totalCost = (formData.supplierCost * formData.totalPassengers) + formData.agentCommission;
                        const profit = totalCost * (margin / 100);
                        const total = totalCost + profit;
                        const selling = total / formData.totalPassengers;

                        setFormData({
                          ...formData,
                          profitMargin: margin,
                          totalAmount: total,
                          sellingPrice: selling,
                          netProfit: profit,
                        });
                      }}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                    <p className="text-xs text-gray-500 mt-1">افتراضي 15%</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      سعر البيع للتذكرة
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.sellingPrice.toFixed(2)}
                      readOnly
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50"
                    />
                    <p className="text-xs text-gray-500 mt-1">محسوب تلقائياً</p>
                  </div>
                </div>

                {/* Summary */}
                <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <p className="text-xs text-gray-600">الإجمالي</p>
                    <p className="text-lg font-bold text-blue-600">{formData.totalAmount.toFixed(2)} ج.م</p>
                  </div>
                  <div className="p-3 bg-green-50 rounded-lg">
                    <p className="text-xs text-gray-600">صافي الربح</p>
                    <p className="text-lg font-bold text-green-600">{formData.netProfit.toFixed(2)} ج.م</p>
                  </div>
                  <div className="p-3 bg-purple-50 rounded-lg">
                    <p className="text-xs text-gray-600">نسبة الربح</p>
                    <p className="text-lg font-bold text-purple-600">{formData.profitMargin.toFixed(1)}%</p>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  ملاحظات
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActiveStep(2)}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  التالي: بيانات الركاب ←
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Passengers */}
          {activeStep === 2 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-900">👥 بيانات الركاب</h3>
                <button
                  type="button"
                  onClick={addPassenger}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <Plus className="w-4 h-4" />
                  إضافة راكب
                </button>
              </div>

              {passengers.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 rounded-lg">
                  <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">لم يتم إضافة ركاب بعد</p>
                  <button
                    type="button"
                    onClick={addPassenger}
                    className="mt-4 text-blue-600 hover:text-blue-700 font-medium"
                  >
                    إضافة راكب الآن
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {passengers.map((passenger, index) => (
                    <div key={index} className="p-4 border border-gray-200 rounded-lg">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="font-bold text-gray-900">راكب {index + 1}</h4>
                        <button
                          type="button"
                          onClick={() => removePassenger(index)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <input
                          type="text"
                          placeholder="الاسم الأول"
                          value={passenger.firstName}
                          onChange={(e) => updatePassenger(index, 'firstName', e.target.value)}
                          className="px-4 py-2 border border-gray-300 rounded-lg"
                        />
                        <input
                          type="text"
                          placeholder="الاسم الأخير"
                          value={passenger.lastName}
                          onChange={(e) => updatePassenger(index, 'lastName', e.target.value)}
                          className="px-4 py-2 border border-gray-300 rounded-lg"
                        />
                        <input
                          type="text"
                          placeholder="رقم الجواز"
                          value={passenger.passportNumber}
                          onChange={(e) => updatePassenger(index, 'passportNumber', e.target.value)}
                          className="px-4 py-2 border border-gray-300 rounded-lg"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setActiveStep(1)}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  ← السابق
                </button>
                <button
                  type="button"
                  onClick={() => setActiveStep(3)}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  التالي: الدفع →
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Payment */}
          {activeStep === 3 && (
            <div className="space-y-6">
              <h3 className="text-lg font-bold text-gray-900">💳 معلومات الدفع</h3>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  المبلغ المدفوع (ج.م)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.paidAmount}
                  onChange={(e) => setFormData({ ...formData, paidAmount: parseFloat(e.target.value) })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-2 p-4 bg-gray-50 rounded-lg">
                <div className="flex justify-between text-sm">
                  <span>الإجمالي:</span>
                  <span className="font-bold">{formData.totalAmount.toFixed(2)} ج.م</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>المدفوع:</span>
                  <span className="font-bold text-green-600">{formData.paidAmount.toFixed(2)} ج.م</span>
                </div>
                <div className="flex justify-between text-sm pt-2 border-t">
                  <span>المتبقي:</span>
                  <span className="font-bold text-red-600">
                    {(formData.totalAmount - formData.paidAmount).toFixed(2)} ج.م
                  </span>
                </div>
              </div>

              <div className="flex justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setActiveStep(2)}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  ← السابق
                </button>
                <button
                  type="submit"
                  disabled={mutation.isPending}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 flex items-center gap-2"
                >
                  {mutation.isPending ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      جاري الحفظ...
                    </>
                  ) : (
                    <>
                      <DollarSign className="w-5 h-5" />
                      {isEdit ? 'حفظ التعديلات' : 'إنشاء الحجز'}
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
