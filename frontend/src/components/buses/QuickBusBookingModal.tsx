import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { 
  X, 
  Bus, 
  Users, 
  Search, 
  Check, 
  MapPin,
  DollarSign,
  Zap
} from 'lucide-react';
import { AdvancedSeatMap } from './AdvancedSeatMap';

interface QuickBusBookingModalProps {
  onClose: () => void;
}

export const QuickBusBookingModal = ({ onClose }: QuickBusBookingModalProps) => {
  const queryClient = useQueryClient();
  const [selectedBusType, setSelectedBusType] = useState<'mercedes' | 'coaster' | 'hiace' | 'minibus'>('mercedes');
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [selectedBusId, setSelectedBusId] = useState<number | null>(null);
  
  // Quick trip details
  const [quickTripDetails, setQuickTripDetails] = useState({
    routeFrom: '',
    routeTo: '',
    tripDate: new Date().toISOString().split('T')[0],
    departureTime: '08:00',
    pricePerSeat: 150,
    busName: 'حافلة سريعة',
    capacity: 50
  });

  // Fetch customers
  const { data: customers } = useQuery({
    queryKey: ['customers'],
    queryFn: async () => {
      try {
        const response = await api.get('/customers');
        return response.data.data || [];
      } catch (error) {
        console.error('Error fetching customers:', error);
        return [];
      }
    },
  });

  // Fetch buses to select from
  const { data: buses } = useQuery({
    queryKey: ['buses'],
    queryFn: async () => {
      try {
        const response = await api.get('/buses');
        return response.data.data || [];
      } catch (error) {
        console.error('Error fetching buses:', error);
        return [];
      }
    },
  });

  // Create quick booking mutation
  const createQuickBookingMutation = useMutation({
    mutationFn: async (data: any) => {
      // تحديد الحافلة: إذا لم يتم اختيار حافلة، نستخدم أول حافلة داخلية (لا يوجد ownerPartnerId)
      let busIdToUse = data.busId;
      
      if (!busIdToUse && buses && buses.length > 0) {
        // البحث عن أول حافلة داخلية (حافلاتنا)
        const internalBus = buses.find((bus: any) => !bus.ownerPartnerId);
        if (internalBus) {
          busIdToUse = internalBus.id;
        } else {
          // إذا لم توجد حافلة داخلية، نستخدم أول حافلة متاحة
          busIdToUse = buses[0].id;
        }
      }
      
      if (!busIdToUse) {
        throw new Error('لا توجد حافلة متاحة. يرجى إضافة حافلة أولاً.');
      }

      // First create a quick trip
      const tripResponse = await api.post('/buses/trips', {
        busId: busIdToUse,
        routeFrom: data.routeFrom,
        routeTo: data.routeTo,
        tripDate: data.tripDate,
        departureTime: data.departureTime,
        arrivalTime: data.arrivalTime || '',
        status: 'scheduled',
        notes: 'رحلة سريعة - حجز مباشر'
      });

      // Then create the booking
      // الحجز السريع يعتبر حجز داخلي (حافلاتنا وكراسينا) ما لم تكن الحافلة المختارة تبع شركة خارجية
      return await api.post('/buses/bookings', {
        customerId: data.customerId,
        busTripId: tripResponse.data.data.id,
        seats: data.seats,
        pricePerSeat: data.pricePerSeat,
        bookingSystem: 'new' // حجز من النظام الجديد
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bus-trips'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      toast.success('تم الحجز بنجاح!');
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل الحجز');
    },
  });

  const filteredCustomers = customers?.filter((customer: any) => {
    if (!customerSearch) return true;
    return customer.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
           customer.phone1?.includes(customerSearch) ||
           customer.nationalId?.includes(customerSearch);
  });

  const handleQuickBooking = () => {
    if (!selectedCustomer) {
      toast.error('يرجى اختيار عميل');
      return;
    }
    if (selectedSeats.length === 0) {
      toast.error('يرجى اختيار مقعد واحد على الأقل');
      return;
    }
    if (!quickTripDetails.routeFrom || !quickTripDetails.routeTo) {
      toast.error('يرجى إدخال المسار');
      return;
    }
    if (!quickTripDetails.tripDate) {
      toast.error('يرجى اختيار التاريخ');
      return;
    }

    createQuickBookingMutation.mutate({
      customerId: selectedCustomer.id,
      seats: selectedSeats,
      busType: selectedBusType,
      busId: selectedBusId, // الحافلة المختارة (أو null لاستخدام حافلة داخلية افتراضية)
      routeFrom: quickTripDetails.routeFrom,
      routeTo: quickTripDetails.routeTo,
      tripDate: quickTripDetails.tripDate,
      departureTime: quickTripDetails.departureTime,
      pricePerSeat: quickTripDetails.pricePerSeat,
      bookingSystem: 'new', // حجز من النظام الجديد
    });
  };

  // Update bus capacity based on type
  useEffect(() => {
    const capacities = {
      mercedes: 50,
      coaster: 30,
      hiace: 14,
      minibus: 20
    };
    setQuickTripDetails(prev => ({
      ...prev,
      capacity: capacities[selectedBusType]
    }));
  }, [selectedBusType]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-7xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 via-pink-600 to-red-600 text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-lg">
              <Zap className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-2xl font-bold">حجز سريع - بدون رحلة مسبقة</h2>
              <p className="text-white/90 text-sm mt-1">أنشئ رحلة واحجز المقاعد فوراً</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column - Trip & Customer Details */}
            <div className="space-y-6">
              {/* Quick Trip Details */}
              <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-5 border border-purple-200">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2 text-purple-800">
                  <MapPin className="w-5 h-5" />
                  تفاصيل الرحلة السريعة
                </h3>
                
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm text-gray-600 mb-1 block">من</label>
                    <input
                      type="text"
                      placeholder="نقطة الانطلاق"
                      value={quickTripDetails.routeFrom}
                      onChange={(e) => setQuickTripDetails(prev => ({ ...prev, routeFrom: e.target.value }))}
                      className="w-full px-3 py-2 border-2 border-purple-200 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600 mb-1 block">إلى</label>
                    <input
                      type="text"
                      placeholder="الوجهة"
                      value={quickTripDetails.routeTo}
                      onChange={(e) => setQuickTripDetails(prev => ({ ...prev, routeTo: e.target.value }))}
                      className="w-full px-3 py-2 border-2 border-purple-200 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600 mb-1 block">التاريخ</label>
                    <input
                      type="date"
                      value={quickTripDetails.tripDate}
                      onChange={(e) => setQuickTripDetails(prev => ({ ...prev, tripDate: e.target.value }))}
                      className="w-full px-3 py-2 border-2 border-purple-200 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600 mb-1 block">وقت المغادرة</label>
                    <input
                      type="time"
                      value={quickTripDetails.departureTime}
                      onChange={(e) => setQuickTripDetails(prev => ({ ...prev, departureTime: e.target.value }))}
                      className="w-full px-3 py-2 border-2 border-purple-200 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-sm text-gray-600 mb-1 block">السعر لكل مقعد</label>
                    <div className="relative">
                      <DollarSign className="absolute right-3 top-1/2 transform -translate-y-1/2 text-purple-500 w-5 h-5" />
                      <input
                        type="number"
                        value={quickTripDetails.pricePerSeat}
                        onChange={(e) => setQuickTripDetails(prev => ({ ...prev, pricePerSeat: Number(e.target.value) }))}
                        className="w-full pr-10 px-3 py-2 border-2 border-purple-200 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                </div>

                {/* Trip Summary */}
                {quickTripDetails.routeFrom && quickTripDetails.routeTo && (
                  <div className="mt-4 p-3 bg-white rounded-lg border border-purple-200">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">المسار:</span>
                      <span className="font-bold text-purple-800">
                        {quickTripDetails.routeFrom} ← {quickTripDetails.routeTo}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm mt-2">
                      <span className="text-gray-600">التوقيت:</span>
                      <span className="font-bold text-purple-800">
                        {quickTripDetails.tripDate} | {quickTripDetails.departureTime}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Customer Selection */}
              <div className="bg-gradient-to-br from-green-50 to-blue-50 rounded-xl p-5 border border-green-200">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2 text-green-800">
                  <Users className="w-5 h-5" />
                  اختر العميل
                </h3>
                
                <div className="relative">
                  <div className="relative">
                    <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="text"
                      placeholder="ابحث عن عميل بالاسم أو الهاتف..."
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                      onFocus={() => setShowCustomerDropdown(true)}
                      className="w-full pr-10 px-4 py-3 border-2 border-green-200 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>

                  {showCustomerDropdown && filteredCustomers && filteredCustomers.length > 0 && (
                    <div className="absolute top-full mt-2 w-full bg-white rounded-lg shadow-lg border max-h-60 overflow-y-auto z-10">
                      {filteredCustomers.slice(0, 10).map((customer: any) => (
                        <button
                          key={customer.id}
                          onClick={() => {
                            setSelectedCustomer(customer);
                            setCustomerSearch(customer.name);
                            setShowCustomerDropdown(false);
                          }}
                          className="w-full px-4 py-3 hover:bg-green-50 text-right border-b last:border-b-0 flex items-center justify-between transition-colors"
                        >
                          <div>
                            <p className="font-bold text-gray-800">{customer.name}</p>
                            <p className="text-sm text-gray-600">{customer.phone1}</p>
                          </div>
                          {selectedCustomer?.id === customer.id && (
                            <Check className="w-5 h-5 text-green-600" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {selectedCustomer && (
                  <div className="mt-3 p-3 bg-white rounded-lg border border-green-200">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold text-green-800">{selectedCustomer.name}</p>
                        <p className="text-sm text-green-600">{selectedCustomer.phone1}</p>
                      </div>
                      <Check className="w-6 h-6 text-green-600" />
                    </div>
                  </div>
                )}
              </div>

              {/* Bus Selection */}
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-5 border border-blue-200">
                <h3 className="font-bold text-lg mb-4 text-blue-800 flex items-center gap-2">
                  <Bus className="w-5 h-5" />
                  اختيار الحافلة
                </h3>
                {buses && buses.length > 0 ? (
                  <div className="space-y-2">
                    <select
                      value={selectedBusId || ''}
                      onChange={(e) => setSelectedBusId(e.target.value ? parseInt(e.target.value) : null)}
                      className="w-full px-4 py-3 border-2 border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                    >
                      <option value="">اختر حافلة (أو اتركه فارغاً لاستخدام حافلة داخلية افتراضية)</option>
                      {buses.map((bus: any) => (
                        <option key={bus.id} value={bus.id}>
                          {bus.name} ({bus.busCode}) - {bus.capacity} مقعد
                          {bus.ownerPartnerId ? ` - [خارجية: ${bus.partnerName || 'شركة خارجية'}]` : ' - [داخلية: حافلاتنا]'}
                        </option>
                      ))}
                    </select>
                    {selectedBusId && (
                      <div className="mt-2 p-3 bg-blue-100 rounded-lg">
                        <p className="text-sm text-blue-800">
                          {(() => {
                            const selectedBus = buses.find((b: any) => b.id === selectedBusId);
                            if (!selectedBus) return '';
                            return selectedBus.ownerPartnerId 
                              ? `⚠️ هذه حافلة خارجية - الحجز سيُحسب كحجز خارجي (كراسي شركات)`
                              : `✅ هذه حافلة داخلية - الحجز سيُحسب كحجز داخلي (حافلاتنا وكراسينا)`;
                          })()}
                        </p>
                      </div>
                    )}
                    {!selectedBusId && (
                      <div className="mt-2 p-3 bg-green-100 rounded-lg">
                        <p className="text-sm text-green-800">
                          ✅ سيتم استخدام حافلة داخلية افتراضية - الحجز سيُحسب كحجز داخلي (حافلاتنا وكراسينا)
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                    <p className="text-sm text-yellow-800">
                      ⚠️ لا توجد حافلات متاحة. يرجى إضافة حافلة أولاً من صفحة الحافلات.
                    </p>
                  </div>
                )}
              </div>

              {/* Bus Type Selection (for seat map capacity) */}
              <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-5 border border-purple-200">
                <h3 className="font-bold text-lg mb-4 text-purple-800">نوع الحافلة (لخريطة المقاعد)</h3>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { type: 'mercedes', name: 'Mercedes 600', seats: 50, color: 'blue' },
                    { type: 'coaster', name: 'Toyota Coaster', seats: 30, color: 'green' },
                    { type: 'hiace', name: 'Toyota HiAce', seats: 14, color: 'purple' },
                    { type: 'minibus', name: 'Mini Bus', seats: 20, color: 'pink' }
                  ].map((bus) => (
                    <button
                      key={bus.type}
                      onClick={() => setSelectedBusType(bus.type as any)}
                      className={`p-4 rounded-xl border-2 transition-all transform hover:scale-105 ${
                        selectedBusType === bus.type 
                          ? `bg-gradient-to-br from-${bus.color}-500 to-${bus.color}-600 text-white border-${bus.color}-600 shadow-lg` 
                          : 'bg-white border-gray-200 hover:border-purple-300 hover:shadow-md'
                      }`}
                    >
                      <Bus className={`w-8 h-8 mx-auto mb-2 ${selectedBusType === bus.type ? 'text-white' : 'text-gray-600'}`} />
                      <p className="font-bold">{bus.name}</p>
                      <p className="text-sm mt-1">{bus.seats} مقعد</p>
                    </button>
                  ))}
                </div>
                <p className="text-xs text-gray-600 mt-2">
                  💡 هذا لتحديد سعة خريطة المقاعد فقط. الحافلة الفعلية المختارة أعلاه هي التي سيتم استخدامها.
                </p>
              </div>
            </div>

            {/* Right Column - Seat Map */}
            <div>
              <AdvancedSeatMap
                busName={quickTripDetails.busName}
                busCapacity={(() => {
                  switch (selectedBusType) {
                    case 'mercedes': return 50;
                    case 'coaster': return 27;
                    case 'hiace': return 14;
                    case 'minibus': return 15;
                    default: return 50;
                  }
                })()}
                busTypeCode={(() => {
                  switch (selectedBusType) {
                    case 'mercedes': return 'MB600';
                    case 'coaster': return 'COAST';
                    case 'hiace': return 'HIACE';
                    case 'minibus': return 'MINI';
                    default: return 'MB600';
                  }
                })()}
                reservedSeats={[]} // No reserved seats in quick mode
                vipSeats={[]} // Can be configured later
                onSeatSelect={setSelectedSeats}
                selectedCustomer={selectedCustomer}
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gradient-to-r from-gray-50 to-gray-100 border-t p-6">
          <div className="flex items-center justify-between">
            <div>
              {selectedSeats.length > 0 && (
                <div className="flex items-center gap-6">
                  <div>
                    <span className="text-sm text-gray-600">المقاعد المحددة: </span>
                    <span className="font-bold text-purple-600">{selectedSeats.join(', ')}</span>
                  </div>
                  <div className="px-4 py-2 bg-green-100 rounded-lg">
                    <span className="text-sm text-green-700">الإجمالي: </span>
                    <span className="text-xl font-bold text-green-800">
                      {selectedSeats.length * quickTripDetails.pricePerSeat} جنيه
                    </span>
                  </div>
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="px-6 py-3 border-2 border-gray-300 rounded-lg hover:bg-gray-100 transition-colors font-bold"
              >
                إلغاء
              </button>
              <button
                onClick={handleQuickBooking}
                disabled={!selectedCustomer || selectedSeats.length === 0 || !quickTripDetails.routeFrom || !quickTripDetails.routeTo || createQuickBookingMutation.isPending}
                className="px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-bold shadow-lg flex items-center gap-2"
              >
                {createQuickBookingMutation.isPending ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    جاري الحجز...
                  </>
                ) : (
                  <>
                    <Zap className="w-5 h-5" />
                    تأكيد الحجز السريع
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
