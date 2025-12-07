import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { CompanyAutocomplete } from '@/components/CompanyAutocomplete';
import { AdvancedSeatMap } from '@/components/buses/AdvancedSeatMap';
import { Bus, Calendar, DollarSign, User, Ticket, Save, Plus, X } from 'lucide-react';
import dayjs from 'dayjs';

interface Passenger {
  id: string;
  name: string;
  phone: string;
  seatNumber: string;
}

/**
 * فورم حجز النقل B2B
 * حجز كرسي/مقاعد باص لشركة معينة
 */
export function TransportBookingForm() {
  const queryClient = useQueryClient();
  
  const [formData, setFormData] = useState({
    companyId: undefined as number | undefined,
    companyName: '',
    busTripId: undefined as number | undefined,
    selectedSeats: [] as string[],
    passengers: [{ id: '1', name: '', phone: '', seatNumber: '' }] as Passenger[],
    sellingPrice: 0,
    paidAmount: 0,
    notes: '',
  });

  // Fetch companies (commented out as not used directly)
  // const { data: companies } = useQuery({
  //   queryKey: ['companies'],
  //   queryFn: async () => {
  //     const response = await api.get('/companies');
  //     return response.data.data || [];
  //   },
  // });

  // Fetch bus trips
  const { data: trips } = useQuery({
    queryKey: ['bus-trips', 'all'],
    queryFn: async () => {
      const response = await api.get('/buses/trips', { params: {} });
      return response.data.data || [];
    },
  });

  // Get selected trip details
  const selectedTrip = trips?.find((t: any) => t.trip?.id === formData.busTripId);

  // Fetch reserved seats for selected trip
  const { data: reservedSeats } = useQuery({
    queryKey: ['reserved-seats', formData.busTripId],
    queryFn: async () => {
      if (!formData.busTripId) return [];
      try {
        const response = await api.get(`/buses/trips/${formData.busTripId}/seats`);
        return response.data.data || [];
      } catch (error) {
        return [];
      }
    },
    enabled: !!formData.busTripId,
  });

  // Create B2B transport booking mutation
  const createBookingMutation = useMutation({
    mutationFn: async (data: any) => {
      return await api.post('/b2b/transport/bookings', data);
    },
    onSuccess: (response) => {
      const receiptNumber = response.data.data?.receiptNumber;
      queryClient.invalidateQueries({ queryKey: ['b2b-transport-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['bus-trips'] });
      queryClient.invalidateQueries({ queryKey: ['reserved-seats'] });
      toast.success(`تم الحجز بنجاح! رقم الإيصال: ${receiptNumber}`);
      
      // Reset form
      setFormData({
        companyId: undefined,
        companyName: '',
        busTripId: undefined,
        selectedSeats: [],
        passengers: [{ id: '1', name: '', phone: '', seatNumber: '' }],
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
    
    // التحقق من أن جميع العملاء لديهم أسماء
    const invalidPassengers = formData.passengers.filter(p => !p.name.trim());
    if (invalidPassengers.length > 0) {
      toast.error('يرجى إدخال اسم جميع المسافرين');
      return;
    }
    
    if (!formData.busTripId) {
      toast.error('يرجى اختيار الرحلة');
      return;
    }
    
    if (formData.selectedSeats.length === 0) {
      toast.error('يرجى اختيار مقعد واحد على الأقل');
      return;
    }
    
    // التحقق من أن جميع المسافرين لديهم مقاعد محددة
    const passengersWithoutSeats = formData.passengers.filter(p => !p.seatNumber || p.seatNumber === '');
    if (passengersWithoutSeats.length > 0) {
      toast.error(`يرجى تحديد مقعد لكل مسافر (${passengersWithoutSeats.length} مسافر بدون مقعد)`);
      return;
    }

    // التحقق من عدم تكرار المقاعد
    const assignedSeats = formData.passengers.map(p => p.seatNumber).filter(s => s && s !== '');
    const uniqueSeats = [...new Set(assignedSeats)];
    if (assignedSeats.length !== uniqueSeats.length) {
      toast.error('لا يمكن أن يكون هناك مسافرين على نفس المقعد');
      return;
    }

    // التحقق من أن جميع المقاعد المحددة مخصصة لمسافرين (لكن نسمح بمقاعد إضافية)
    // لا نمنع الحجز إذا كان هناك مقاعد إضافية غير مخصصة
    
    if (formData.sellingPrice <= 0) {
      toast.error('يرجى إدخال سعر البيع');
      return;
    }

    // إعداد بيانات المسافرين مع المقاعد المحددة لكل واحد
    // استخدام المقاعد من بيانات المسافرين بدلاً من selectedSeats
    const seatNumbers = formData.passengers
      .map(p => p.seatNumber)
      .filter(s => s && s !== '');
    
    // إذا لم تكن هناك مقاعد من المسافرين، استخدم selectedSeats
    const finalSeatNumbers = seatNumbers.length > 0 ? seatNumbers : formData.selectedSeats;
    
    const passengersData = formData.passengers.map((p) => ({
      name: p.name,
      phone: p.phone || null,
      seatNumber: p.seatNumber || '',
    }));

    // استخدام بيانات المسافر الأول كبيانات رئيسية (للتوافق مع الـ backend الحالي)
    const primaryPassenger = passengersData[0];

    createBookingMutation.mutate({
      companyId: formData.companyId || null,
      companyName: formData.companyName || null,
      customerName: primaryPassenger.name,
      customerPhone: primaryPassenger.phone || null,
      busTripId: formData.busTripId,
      seatNumbers: finalSeatNumbers,
      sellingPrice: formData.sellingPrice,
      paidAmount: formData.paidAmount || 0,
      notes: formData.notes || null,
      passengers: passengersData, // إرسال بيانات جميع المسافرين
    });
  };

  const addPassenger = () => {
    // السماح بإضافة مسافر حتى لو لم تكن هناك مقاعد محددة (سيختار المستخدم المقاعد لاحقاً)
    // أو إذا كان عدد المسافرين أقل من عدد المقاعد المحددة
    // السماح بإضافة مسافر إضافي حتى لو كان العدد متساوياً (لإضافة مسافر قبل اختيار مقعد إضافي)
    
    const newId = String(Date.now() + Math.random());
    setFormData({
      ...formData,
      passengers: [...formData.passengers, { id: newId, name: '', phone: '', seatNumber: '' }],
    });
  };

  const removePassenger = (id: string) => {
    if (formData.passengers.length === 1) {
      toast.error('يجب أن يكون هناك مسافر واحد على الأقل');
      return;
    }
    
    setFormData({
      ...formData,
      passengers: formData.passengers.filter(p => p.id !== id),
      // إزالة المقعد المرتبط بهذا المسافر إذا كان محدداً
      selectedSeats: formData.selectedSeats.filter((_, index) => {
        const passengerIndex = formData.passengers.findIndex(p => p.id === id);
        return index !== passengerIndex;
      }),
    });
  };

  const updatePassenger = (id: string, field: keyof Passenger, value: string) => {
    setFormData({
      ...formData,
      passengers: formData.passengers.map(p => 
        p.id === id ? { ...p, [field]: value } : p
      ),
    });
  };

  const assignSeatToPassenger = (passengerId: string, seatNumber: string) => {
    // التحقق من أن المقعد غير مخصص لمسافر آخر
    const isSeatTaken = formData.passengers.some(p => 
      p.id !== passengerId && p.seatNumber === seatNumber && seatNumber !== ''
    );
    
    if (isSeatTaken) {
      toast.error(`المقعد ${seatNumber} محجوز بالفعل لمسافر آخر`);
      return;
    }

    setFormData({
      ...formData,
      passengers: formData.passengers.map(p => 
        p.id === passengerId ? { ...p, seatNumber } : p
      ),
    });
  };

  // const assignSeatToPassenger = (passengerId: string, seatNumber: string) => {
  //   setFormData({
  //     ...formData,
  //     passengers: formData.passengers.map(p => 
  //       p.id === passengerId ? { ...p, seatNumber } : p
  //     ),
  //   });
  // };
  const totalAmount = formData.sellingPrice * formData.selectedSeats.length;
  const remainingAmount = totalAmount - formData.paidAmount;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-xl border border-blue-200">
        <h2 className="text-xl font-bold text-blue-900 flex items-center gap-2">
          <Bus className="w-6 h-6" />
          حجز نقل B2B - كراسي الباص للشركات
        </h2>
        <p className="text-sm text-blue-700 mt-1">
          حجز كرسي/مقاعد باص معين لشركة معينة - سيتم إنشاء إيصال تلقائياً
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column - Form Fields */}
        <div className="space-y-6">
          {/* Company Selection */}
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

              {/* قائمة المسافرين */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-bold text-gray-700">
                    بيانات المسافرين <span className="text-red-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={addPassenger}
                    className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-bold transition-all"
                    title="إضافة مسافر جديد"
                  >
                    <Plus className="w-4 h-4" />
                    إضافة مسافر
                  </button>
                </div>

                {formData.passengers.map((passenger, index) => {
                  // المقاعد المتاحة لهذا المسافر (غير مخصصة لمسافرين آخرين)
                  const availableSeats = formData.selectedSeats.filter(seat => {
                    const isTaken = formData.passengers.some(p => 
                      p.id !== passenger.id && p.seatNumber === seat
                    );
                    return !isTaken;
                  });
                  
                  // المقعد الحالي للمسافر
                  const currentSeat = passenger.seatNumber || formData.selectedSeats[index] || '';
                  
                  return (
                    <div key={passenger.id} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-bold text-gray-800 flex items-center gap-2">
                          <User className="w-4 h-4" />
                          مسافر {index + 1}
                          {currentSeat && (
                            <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded font-bold">
                              مقعد: {currentSeat}
                            </span>
                          )}
                        </h4>
                        {formData.passengers.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removePassenger(passenger.id)}
                            className="text-red-600 hover:text-red-700 p-1"
                            title="حذف المسافر"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-1 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-gray-600 mb-1">
                            اسم المسافر <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={passenger.name}
                            onChange={(e) => updatePassenger(passenger.id, 'name', e.target.value)}
                            className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            placeholder="اسم المسافر كما في الهوية"
                            required
                          />
                        </div>
                        
                        <div>
                          <label className="block text-xs font-bold text-gray-600 mb-1">
                            رقم الهاتف (اختياري)
                          </label>
                          <input
                            type="text"
                            value={passenger.phone}
                            onChange={(e) => updatePassenger(passenger.id, 'phone', e.target.value)}
                            className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            placeholder="رقم الهاتف"
                          />
                        </div>

                        {/* اختيار المقعد */}
                        {formData.selectedSeats.length > 0 && (
                          <div>
                            <label className="block text-xs font-bold text-gray-600 mb-1">
                              اختيار المقعد <span className="text-red-500">*</span>
                            </label>
                            <select
                              value={currentSeat}
                              onChange={(e) => assignSeatToPassenger(passenger.id, e.target.value)}
                              className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                              required
                            >
                              <option value="">-- اختر مقعد --</option>
                              {formData.selectedSeats.map((seat) => {
                                const isTaken = formData.passengers.some(p => 
                                  p.id !== passenger.id && p.seatNumber === seat
                                );
                                return (
                                  <option 
                                    key={seat} 
                                    value={seat}
                                    disabled={isTaken}
                                    className={isTaken ? 'text-gray-400' : ''}
                                  >
                                    {seat} {isTaken ? '(محجوز لمسافر آخر)' : ''}
                                  </option>
                                );
                              })}
                            </select>
                            {availableSeats.length < formData.selectedSeats.length && (
                              <p className="text-xs text-yellow-600 mt-1">
                                ⚠️ بعض المقاعد محجوزة لمسافرين آخرين
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {formData.selectedSeats.length > 0 && formData.passengers.length < formData.selectedSeats.length && (
                  <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-xs text-yellow-800">
                      ⚠️ لديك {formData.selectedSeats.length} مقعد محدد، لكن {formData.passengers.length} مسافر فقط. 
                      اضغط على "إضافة مسافر" لإضافة المزيد.
                    </p>
                  </div>
                )}
                {formData.passengers.length > formData.selectedSeats.length && (
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-xs text-blue-800">
                      ℹ️ لديك {formData.passengers.length} مسافر، لكن {formData.selectedSeats.length} مقعد محدد فقط. 
                      يمكنك اختيار مقاعد إضافية من خريطة المقاعد.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Trip Selection */}
          <div className="bg-white p-6 rounded-xl border shadow-sm">
            <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-gray-500" />
              اختيار الرحلة
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  الرحلة <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.busTripId || ''}
                  onChange={(e) => {
                    const tripId = e.target.value ? parseInt(e.target.value) : undefined;
                    setFormData({
                      ...formData,
                      busTripId: tripId,
                      selectedSeats: [], // Reset seats when trip changes
                    });
                  }}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  required
                >
                  <option value="">-- اختر رحلة --</option>
                  {trips?.map((item: any) => {
                    const tripDate = item.trip?.tripDate || '';
                    const today = dayjs().format('YYYY-MM-DD');
                    const isPastTrip = tripDate < today;
                    return (
                      <option key={item.trip.id} value={item.trip.id}>
                        {isPastTrip && '⚠️ '}
                        {item.trip.routeFrom} → {item.trip.routeTo} | {item.trip.tripDate} | {item.bus?.name} ({item.bus?.capacity} مقعد)
                        {isPastTrip && ' (رحلة قديمة)'}
                      </option>
                    );
                  })}
                </select>
              </div>

              {selectedTrip && (
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">من:</span>
                      <p className="font-bold text-gray-900">{selectedTrip.trip?.routeFrom}</p>
                    </div>
                    <div>
                      <span className="text-gray-600">إلى:</span>
                      <p className="font-bold text-gray-900">{selectedTrip.trip?.routeTo}</p>
                    </div>
                    <div>
                      <span className="text-gray-600">التاريخ:</span>
                      <p className="font-bold text-gray-900">{selectedTrip.trip?.tripDate}</p>
                    </div>
                    {selectedTrip.trip?.departureTime && (
                      <div>
                        <span className="text-gray-600">وقت المغادرة:</span>
                        <p className="font-bold text-gray-900">{selectedTrip.trip?.departureTime}</p>
                      </div>
                    )}
                    <div>
                      <span className="text-gray-600">الحافلة:</span>
                      <p className="font-bold text-gray-900">{selectedTrip.bus?.name} ({selectedTrip.bus?.busCode})</p>
                    </div>
                    <div>
                      <span className="text-gray-600">السعة:</span>
                      <p className="font-bold text-gray-900">{selectedTrip.bus?.capacity} مقعد</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Financial Details */}
          <div className="bg-white p-6 rounded-xl border shadow-sm">
            <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-gray-500" />
              البيانات المالية
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  سعر البيع لكل مقعد (ج.م) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  value={formData.sellingPrice || ''}
                  onChange={(e) => setFormData({ ...formData, sellingPrice: Number(e.target.value) })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-bold text-lg"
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
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="0"
                  min="0"
                  step="0.01"
                />
              </div>

              {/* Summary */}
              <div className="p-4 bg-gray-900 text-white rounded-lg">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>عدد المقاعد:</span>
                    <span className="font-bold">{formData.selectedSeats.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>سعر المقعد:</span>
                    <span className="font-bold">{formData.sellingPrice.toLocaleString()} ج.م</span>
                  </div>
                  <div className="border-t border-gray-700 my-2"></div>
                  <div className="flex justify-between text-lg">
                    <span>الإجمالي:</span>
                    <span className="font-bold">{totalAmount.toLocaleString()} ج.م</span>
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
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              rows={3}
              placeholder="أي ملاحظات إضافية..."
            />
          </div>
        </div>

        {/* Right Column - Seat Map */}
        <div className="space-y-6">
          {formData.busTripId ? (
            <div className="bg-white p-6 rounded-xl border shadow-sm">
              <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Ticket className="w-5 h-5 text-gray-500" />
                اختيار المقاعد
              </h3>
              
              <AdvancedSeatMap
                busName={selectedTrip?.bus?.name || 'حافلة'}
                busCapacity={selectedTrip?.bus?.capacity || 50}
                busTypeCode={(() => {
                  // تحديد نوع الباص من السعة أو الكود
                  const capacity = selectedTrip?.bus?.capacity || 50;
                  const busCode = selectedTrip?.bus?.busCode || '';
                  
                  // إذا كان هناك busCode محدد وليس 'BUS'، استخدمه
                  if (busCode && busCode.toUpperCase() !== 'BUS') {
                    const codeUpper = busCode.toUpperCase();
                    if (codeUpper.includes('MB600') || codeUpper.includes('600')) return 'MB600';
                    if (codeUpper.includes('MB500') || codeUpper.includes('500')) return 'MB500';
                    if (codeUpper.includes('COAST') || codeUpper.includes('COASTER')) return 'COAST';
                    if (codeUpper.includes('HIACE')) return 'HIACE';
                    if (codeUpper.includes('MINI')) return 'MINI';
                    return codeUpper;
                  }
                  
                  // خلاف ذلك، استخدم السعة لتحديد النوع
                  if (capacity <= 15) return 'MINI';
                  if (capacity <= 20) return 'HIACE';
                  if (capacity <= 30) return 'COAST';
                  if (capacity <= 45) return 'MB500';
                  return 'MB600';
                })()}
                reservedSeats={reservedSeats?.map((s: any) => ({
                  seatNumber: s.seatNumber,
                  customerId: s.customerId || 0,
                  customerName: s.customerName || 'محجوز',
                  status: s.status || 'confirmed',
                })) || []}
                vipSeats={[]}
                onSeatSelect={(seats) => {
                  // تحديث المقاعد المحددة
                  const currentPassengers = formData.passengers;
                  
                  // إذا تم تقليل عدد المقاعد، احذف المسافرين الزائدين أو أزل مقاعدهم
                  if (seats.length < currentPassengers.length) {
                    // إزالة المقاعد المحذوفة من المسافرين
                    const updatedPassengers = currentPassengers.map(p => {
                      if (seats.includes(p.seatNumber)) {
                        return p; // احتفظ بالمسافر إذا كان مقعده لا يزال موجوداً
                      } else {
                        return { ...p, seatNumber: '' }; // أزل المقعد إذا لم يعد موجوداً
                      }
                    });
                    
                    // احذف المسافرين الذين لا يملكون مقاعد ولا بيانات
                    const filteredPassengers = updatedPassengers.filter((p, index) => {
                      // احتفظ بالمسافر إذا كان لديه مقعد أو بيانات أو كان الأول
                      return p.seatNumber || p.name || index === 0;
                    });
                    
                    setFormData({
                      ...formData,
                      selectedSeats: seats,
                      passengers: filteredPassengers.length > 0 ? filteredPassengers : [{
                        id: String(Date.now()),
                        name: '',
                        phone: '',
                        seatNumber: '',
                      }],
                    });
                  } else {
                    // إذا تم زيادة عدد المقاعد، أضف مسافرين جدد فقط إذا لزم الأمر
                    const newPassengers = [...currentPassengers];
                    
                    // ربط المقاعد الجديدة بمسافرين موجودين بدون مقاعد
                    const passengersWithoutSeats = newPassengers.filter(p => !p.seatNumber || p.seatNumber === '');
                    const newSeats = seats.filter(seat => !currentPassengers.some(p => p.seatNumber === seat));
                    
                    // ربط المقاعد الجديدة بالمسافرين بدون مقاعد
                    newSeats.forEach((seat, index) => {
                      if (passengersWithoutSeats[index]) {
                        passengersWithoutSeats[index].seatNumber = seat;
                      }
                    });
                    
                    // إذا كان هناك مقاعد إضافية، أضف مسافرين جدد
                    const remainingSeats = newSeats.slice(passengersWithoutSeats.length);
                    remainingSeats.forEach(seat => {
                      newPassengers.push({
                        id: String(Date.now() + Math.random()),
                        name: '',
                        phone: '',
                        seatNumber: seat,
                      });
                    });
                    
                    setFormData({
                      ...formData,
                      selectedSeats: seats,
                      passengers: newPassengers,
                    });
                  }
                }}
                selectedCustomer={null}
              />

              {formData.selectedSeats.length > 0 && (
                <div className="mt-4 p-4 bg-green-50 rounded-lg border border-green-200">
                  <p className="text-sm font-bold text-green-800 mb-2">المقاعد المحددة:</p>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {formData.selectedSeats.map((seat, index) => {
                      const passenger = formData.passengers[index];
                      return (
                        <div key={seat} className="flex flex-col items-center">
                          <span className="px-3 py-1 bg-green-600 text-white rounded-lg font-bold">
                            {seat}
                          </span>
                          {passenger?.name && (
                            <span className="text-xs text-gray-600 mt-1">{passenger.name}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div className="border-t border-green-300 pt-2">
                    <p className="text-xs text-green-700">
                      عدد المقاعد: {formData.selectedSeats.length} | 
                      عدد المسافرين: {formData.passengers.length} |
                      الإجمالي: {(formData.sellingPrice * formData.selectedSeats.length).toLocaleString()} ج.م
                    </p>
                    {(() => {
                      const passengersWithSeats = formData.passengers.filter(p => p.seatNumber && p.seatNumber !== '').length;
                      const unassignedSeats = formData.selectedSeats.filter(seat => 
                        !formData.passengers.some(p => p.seatNumber === seat)
                      );
                      
                      if (unassignedSeats.length > 0) {
                        return (
                          <p className="text-xs text-yellow-700 mt-1">
                            ⚠️ المقاعد التالية غير مخصصة: {unassignedSeats.join(', ')}
                          </p>
                        );
                      }
                      
                      if (passengersWithSeats < formData.passengers.length) {
                        return (
                          <p className="text-xs text-yellow-700 mt-1">
                            ⚠️ {formData.passengers.length - passengersWithSeats} مسافر بدون مقعد محدد
                          </p>
                        );
                      }
                      
                      return null;
                    })()}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-gray-50 p-12 rounded-xl border-2 border-dashed text-center">
              <Bus className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 font-medium">يرجى اختيار الرحلة أولاً</p>
              <p className="text-sm text-gray-400 mt-2">لإظهار خريطة المقاعد</p>
              <p className="text-xs text-gray-400 mt-1">يمكنك كتابة اسم العميل ورقم الهاتف مباشرة في الفورم أعلاه</p>
            </div>
          )}
        </div>
      </div>

      {/* Submit Button */}
      <div className="flex justify-end gap-4">
        <button
          type="submit"
          disabled={createBookingMutation.isPending}
          className="px-8 py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-bold text-lg shadow-lg hover:from-blue-700 hover:to-blue-800 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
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

