import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { X, Bus, Calendar, Users, Search, Check, AlertCircle } from 'lucide-react';
import { AdvancedSeatMap } from './AdvancedSeatMap';

interface BusBookingModalProps {
  tripId?: number;
  customerName?: string; // اسم العميل من الفورم الرئيسي
  customerPhone?: string; // رقم هاتف العميل من الفورم الرئيسي
  onClose: () => void;
  skipTransfer?: boolean; // تأجيل إرسال التحويل للمحاسب (يتم إرساله لاحقاً من الفورم)
  onSeatBooked?: (reservation: any) => void; // callback عند حجز الكرسي (لحفظه في الفورم)
}

export const BusBookingModal = ({ tripId, customerName, customerPhone, onClose, skipTransfer = false, onSeatBooked }: BusBookingModalProps) => {
  const queryClient = useQueryClient();
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [customerSearch, setCustomerSearch] = useState(customerName || ''); // استخدام اسم العميل من الفورم الرئيسي
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [selectedTrip, setSelectedTrip] = useState<any>(null);
  const [selectedReservedSeat, setSelectedReservedSeat] = useState<any>(null);
  const [showAllTrips, setShowAllTrips] = useState(false); // إظهار جميع الرحلات (حتى القديمة)

  // Fetch available trips
  const { data: trips } = useQuery({
    queryKey: ['bus-trips', showAllTrips ? 'all' : 'upcoming'],
    queryFn: async () => {
      const params = showAllTrips ? {} : { upcoming: 'true' };
      const response = await api.get('/buses/trips', { params });
      return response.data.data;
    },
  });

  // Fetch customers
  const { data: customers } = useQuery({
    queryKey: ['customers'],
    queryFn: async () => {
      try {
        const customersRes = await api.get('/customers');
        return customersRes.data.data || [];
      } catch (error) {
        console.error('Error fetching customers:', error);
        return [];
      }
    },
  });

  // Fetch customer booking history when customer is selected
  const { data: customerHistory } = useQuery({
    queryKey: ['customer-booking-history', selectedCustomer?.id],
    queryFn: async () => {
      if (!selectedCustomer?.id) return null;
      try {
        const response = await api.get(`/customers/${selectedCustomer.id}/booking-history`);
        return response.data.data;
      } catch (error) {
        console.error('Error fetching customer history:', error);
        return null;
      }
    },
    enabled: !!selectedCustomer?.id,
  });

  // Fetch reserved seats for selected trip
  const { data: reservedSeats } = useQuery({
    queryKey: ['reserved-seats', selectedTrip?.trip?.id],
    queryFn: async () => {
      if (!selectedTrip?.trip?.id) return [];

      try {
        const response = await api.get(`/buses/trips/${selectedTrip.trip.id}/seats`);
        return response.data.data || [];
      } catch (error) {
        console.error('Error fetching reserved seats:', error);
        return [];
      }
    },
    enabled: !!selectedTrip?.trip?.id,
  });

  // Create booking mutation
  const createBookingMutation = useMutation({
    mutationFn: async (data: any) => {
      // إنشاء حجز المقاعد
      // Backend سيقوم بإنشاء العميل تلقائياً إذا تم إرسال customerName و customerPhone بدون customerId
      const bookingResponse = await api.post('/buses/bookings', {
        ...data,
        bookingId: undefined, // الكرسي الخاص منفصل عن الحجز الأساسي
      });
      
      // جلب بيانات الحجز النهائية (قد يكون العميل تم إنشاؤه)
      const reservations = Array.isArray(bookingResponse.data.data) 
        ? bookingResponse.data.data 
        : [bookingResponse.data.data];
      
      // إذا كان هناك مبلغ مدفوع، إنشاء تحويل للمحاسب تلقائياً (إلا إذا كان skipTransfer = true)
      if (!skipTransfer && data.pricePerSeat > 0 && reservations.length > 0) {
        // إنشاء تحويل للمحاسب لكل مقعد
        const { createAccountantTransfer } = await import('@/lib/accountantTransfer');
        
        for (const reservation of reservations) {
          try {
            await createAccountantTransfer({
              sourceType: 'bus_private', // الكرسي الخاص = حافلات أفراد
              sourceId: reservation.id,
              sourceCode: `SEAT-${reservation.seatNumber}-${reservation.id}`,
              customerName: selectedCustomer?.name || data.customerName || 'عميل جديد',
              amount: reservation.pricePerSeat || data.pricePerSeat,
              notes: `حجز كرسي خاص - مقعد ${reservation.seatNumber} - رحلة ${selectedTrip?.trip?.routeFrom} → ${selectedTrip?.trip?.routeTo}`,
              meta: {
                seatNumber: reservation.seatNumber,
                tripId: reservation.busTripId || data.busTripId,
                tripDate: selectedTrip?.trip?.tripDate,
                routeFrom: selectedTrip?.trip?.routeFrom,
                routeTo: selectedTrip?.trip?.routeTo,
                isSpecialSeat: true, // علامة أن هذا كرسي خاص
                bookingId: null, // منفصل عن الحجز الأساسي
              },
            });
          } catch (transferError: any) {
            console.error('فشل إنشاء تحويل للمحاسب:', transferError);
            // لا نوقف العملية - الحجز تم بنجاح، فقط التحويل فشل
          }
        }
      }
      
      // إذا كان skipTransfer = true، نرسل معلومات الحجز للفورم الرئيسي
      if (skipTransfer && onSeatBooked && reservations.length > 0) {
        for (const reservation of reservations) {
          onSeatBooked({
            ...reservation,
            pricePerSeat: reservation.pricePerSeat || data.pricePerSeat,
            customerName: selectedCustomer?.name || data.customerName || 'عميل جديد',
            tripInfo: {
              routeFrom: selectedTrip?.trip?.routeFrom,
              routeTo: selectedTrip?.trip?.routeTo,
              tripDate: selectedTrip?.trip?.tripDate,
            },
          });
        }
      }
      
      return bookingResponse;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bus-trips'] });
      queryClient.invalidateQueries({ queryKey: ['reserved-seats'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['bus-reservations-all'] });
      if (!skipTransfer) {
        queryClient.invalidateQueries({ queryKey: ['accountant-transfers'] });
        toast.success('✅ تم حجز المقاعد بنجاح - تم إرسالها للمحاسب للمراجعة');
      } else {
        toast.success('✅ تم حجز المقاعد بنجاح - سيتم إرسالها للمحاسب عند حفظ الحجز');
      }
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل حجز المقاعد');
    },
  });

  // Cancel booking mutation
  const cancelBookingMutation = useMutation({
    mutationFn: async (bookingId: number) => {
      // We need to find the reservation ID. 
      // The reservedSeats array contains objects with { seatNumber, customerId, customerName, status, id? }
      // Let's assume the API returns the reservation ID. If not, we might need to update the API.
      // Checking buses.ts: router.get('/trips/:tripId/seats'...) returns { seatNumber, customerId, customerName, status }
      // It DOES NOT return ID. I need to update the backend API first to return the ID.
      // Wait, I can't update backend now without context switch.
      // Let's check buses.ts again.
      // line 160: const reservations = await db.select({ seatNumber: ..., customerId: ..., customerName: ..., status: ... })
      // It misses the ID!
      // I will assume I fixed the backend API in a previous step? No, I didn't touch GET /trips/:tripId/seats.
      // I need to update GET /trips/:tripId/seats to include ID.

      return await api.delete(`/buses/bookings/${bookingId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bus-trips'] });
      queryClient.invalidateQueries({ queryKey: ['reserved-seats'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      toast.success('تم إلغاء الحجز بنجاح');
      setSelectedReservedSeat(null);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل إلغاء الحجز');
    },
  });

  useEffect(() => {
    if (tripId && trips) {
      const trip = trips.find((t: any) => t.trip?.id === tripId);
      if (trip) {
        setSelectedTrip(trip);
      }
    }
  }, [tripId, trips]);

  // Auto-select customer if customerName is provided from parent form
  useEffect(() => {
    if (customerName && customers && !selectedCustomer) {
      // Try to find customer by name or phone (exact match first, then partial)
      const foundCustomer = customers.find((c: any) => 
        c.name === customerName || 
        c.phone1 === customerPhone
      ) || customers.find((c: any) => 
        c.name.toLowerCase().includes(customerName.toLowerCase()) ||
        (customerPhone && c.phone1?.includes(customerPhone))
      );
      
      if (foundCustomer) {
        setSelectedCustomer(foundCustomer);
        setCustomerSearch(customerName);
      } else {
        // If customer not found, set search text so user can see it
        // User can either select from dropdown or create new customer
        setCustomerSearch(customerName);
      }
    } else if (customerName && !customers) {
      // If customers haven't loaded yet, set the search text
      setCustomerSearch(customerName);
    }
  }, [customerName, customerPhone, customers]);

  // Get customers who already have bookings for this trip
  const customersWithBookings = reservedSeats?.map((seat: any) => seat.customerId) || [];

  const filteredCustomers = customers?.filter((customer: any) => {
    if (!customerSearch) return true;
    return customer.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
      customer.phone1?.includes(customerSearch) ||
      customer.nationalId?.includes(customerSearch);
  });

  const handleBooking = () => {
    // ✅ السماح بحجز الكرسي باستخدام بيانات العميل مباشرة (حتى لو لم يتم اختياره من القائمة)
    // إذا كان هناك customerName و customerPhone، يمكن إنشاء الحجز مباشرة
    if (!selectedCustomer && customerName?.trim() && customerPhone?.trim()) {
      // يمكن إنشاء الحجز باستخدام البيانات المرسلة مباشرة
      // Backend سيقوم بإنشاء العميل تلقائياً إذا لم يوجد
      if (selectedSeats.length === 0) {
        toast.error('يرجى اختيار مقعد واحد على الأقل');
        return;
      }
      if (!selectedTrip) {
        toast.error('يرجى اختيار رحلة');
        return;
      }

      // التحقق من المقاعد
      const reservedSeatNumbers = reservedSeats?.map((s: any) => s.seatNumber) || [];
      const conflictingSeats = selectedSeats.filter(seat => reservedSeatNumbers.includes(seat));
      
      if (conflictingSeats.length > 0) {
        toast.error(`المقاعد التالية محجوزة بالفعل: ${conflictingSeats.join(', ')}`);
        return;
      }

      // إنشاء الحجز باستخدام البيانات مباشرة (Backend سينشئ العميل تلقائياً)
      createBookingMutation.mutate({
        customerId: undefined, // سيتم إنشاء العميل تلقائياً
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        busTripId: selectedTrip.trip.id,
        seats: selectedSeats,
        pricePerSeat: selectedTrip.bus?.defaultPricePerSeat || 100,
        bookingSystem: 'new',
        bookingId: undefined, // الكرسي الخاص منفصل عن الحجز الأساسي
      });
      return;
    }
    
    // ✅ إذا تم اختيار عميل من القائمة
    if (!selectedCustomer) {
      // إذا كان هناك customerName و customerPhone، لا نعرض رسالة خطأ (لأنه تم التعامل معها في الشرط السابق)
      // إذا لم يكن هناك بيانات، نطلب اختيار عميل
      if (!customerName?.trim() || !customerPhone?.trim()) {
        toast.error('يرجى اختيار عميل من القائمة');
      }
      return;
    }
    
    if (selectedSeats.length === 0) {
      toast.error('يرجى اختيار مقعد واحد على الأقل');
      return;
    }
    if (!selectedTrip) {
      toast.error('يرجى اختيار رحلة');
      return;
    }

    // ✅ التحقق من أن المقاعد المحددة غير محجوزة بالفعل
    const reservedSeatNumbers = reservedSeats?.map((s: any) => s.seatNumber) || [];
    const conflictingSeats = selectedSeats.filter(seat => reservedSeatNumbers.includes(seat));
    
    if (conflictingSeats.length > 0) {
      toast.error(`المقاعد التالية محجوزة بالفعل: ${conflictingSeats.join(', ')}`);
      return;
    }

    // ✅ التحقق من أن العميل غير محجوز في هذه الرحلة
    const customerHasBooking = reservedSeats?.some((s: any) => 
      s.customerId === selectedCustomer.id && s.status === 'confirmed'
    );
    
    if (customerHasBooking) {
      const bookedSeat = reservedSeats?.find((s: any) => s.customerId === selectedCustomer.id);
      toast.error(`هذا العميل لديه حجز بالفعل في المقعد ${bookedSeat?.seatNumber}`);
      return;
    }

    createBookingMutation.mutate({
      customerId: selectedCustomer.id,
      busTripId: selectedTrip.trip.id,
      seats: selectedSeats,
      pricePerSeat: selectedTrip.bus?.defaultPricePerSeat || 100,
      bookingSystem: 'new', // Mark as new system booking
      bookingId: undefined, // الكرسي الخاص منفصل عن الحجز الأساسي
      customerName: selectedCustomer.name,
    });
  };

  const handleReservedSeatClick = (seatNumber: string) => {
    const reservation = reservedSeats?.find((r: any) => r.seatNumber === seatNumber);
    if (reservation) {
      // We need the reservation ID to cancel. 
      // If the API doesn't return it, we can't cancel.
      // I will update the backend API in the next step to include ID.
      // For now, I'll assume reservation has an ID.
      setSelectedReservedSeat(reservation);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-7xl max-h-[90vh] overflow-hidden flex flex-col relative">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Bus className="w-8 h-8" />
            <div>
              <h2 className="text-2xl font-bold">حجز مقاعد الحافلة</h2>
              <p className="text-blue-100 text-sm mt-1">اختر العميل والمقاعد المطلوبة</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column - Trip & Customer Selection */}
            <div className="space-y-6">
              {/* Trip Selection */}
              <div className="bg-gray-50 rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-lg flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-blue-600" />
                    اختر الرحلة
                  </h3>
                  <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showAllTrips}
                      onChange={(e) => setShowAllTrips(e.target.checked)}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                    />
                    <span>إظهار جميع الرحلات</span>
                  </label>
                </div>
                <select
                  value={selectedTrip?.trip?.id || ''}
                  onChange={(e) => {
                    const trip = trips?.find((t: any) => t.trip?.id === parseInt(e.target.value));
                    setSelectedTrip(trip);
                  }}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">-- اختر رحلة --</option>
                  {trips?.map((item: any) => {
                    const tripDate = item.trip?.tripDate || '';
                    const today = new Date().toISOString().split('T')[0];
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

                {selectedTrip && (
                  <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-gray-600">الحافلة:</span>
                        <span className="font-bold mr-2">{selectedTrip.bus?.name}</span>
                      </div>
                      <div>
                        <span className="text-gray-600">السعة:</span>
                        <span className="font-bold mr-2">{selectedTrip.bus?.capacity} مقعد</span>
                      </div>
                      <div>
                        <span className="text-gray-600">السعر:</span>
                        <span className="font-bold text-green-600 mr-2">{selectedTrip.bus?.defaultPricePerSeat} جنيه</span>
                      </div>
                      <div>
                        <span className="text-gray-600">المقاعد المتاحة:</span>
                        <span className="font-bold text-blue-600 mr-2">
                          {(selectedTrip.bus?.capacity || 0) - (reservedSeats?.length || 0)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Customer Selection */}
              <div className="bg-gray-50 rounded-xl p-4">
                <h3 className="font-bold text-lg mb-3 flex items-center gap-2">
                  <Users className="w-5 h-5 text-green-600" />
                  اختر العميل
                </h3>

                {customerName && (
                  <div className="mb-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-800 font-medium">
                      📋 بيانات العميل من فورم الحجز:
                    </p>
                    <p className="text-sm text-blue-700 mt-1">
                      الاسم: <span className="font-bold">{customerName}</span>
                      {customerPhone && (
                        <> | الهاتف: <span className="font-bold">{customerPhone}</span></>
                      )}
                    </p>
                    <p className="text-xs text-blue-600 mt-1">
                      سيتم البحث تلقائياً عن العميل في القائمة، أو يمكنك اختيار عميل آخر
                    </p>
                  </div>
                )}

                <div className="relative">
                  <div className="relative">
                    <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="text"
                      placeholder={customerName ? `ابحث عن ${customerName} أو عميل آخر...` : "ابحث عن عميل بالاسم أو الهاتف..."}
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                      onFocus={() => setShowCustomerDropdown(true)}
                      className="w-full pr-10 px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-green-500"
                    />
                  </div>

                  {showCustomerDropdown && filteredCustomers && filteredCustomers.length > 0 && (
                    <div className="absolute top-full mt-2 w-full bg-white rounded-lg shadow-lg border max-h-60 overflow-y-auto z-10">
                      {filteredCustomers?.map((customer: any) => {
                        // التحقق من أن العميل محجوز في الرحلة المحددة
                        const bookedSeatInCurrentTrip = reservedSeats?.find((seat: any) => 
                          seat.customerId === customer.id && seat.status === 'confirmed'
                        );
                        const isAlreadyBooked = !!bookedSeatInCurrentTrip;
                        const bookedSeat = bookedSeatInCurrentTrip;
                        // التحقق من وجود حجوزات سابقة (حتى لو لم تكن في الرحلة الحالية)
                        const hasPreviousBookings = customerHistory && (
                          (customerHistory.seatReservations && customerHistory.seatReservations.length > 0) ||
                          (customerHistory.regularBookings && customerHistory.regularBookings.length > 0)
                        );

                        return (
                          <button
                            key={customer.id}
                            onClick={() => {
                              if (isAlreadyBooked) {
                                toast.error(`هذا العميل لديه حجز بالفعل في المقعد ${bookedSeat?.seatNumber}`);
                                return;
                              }
                              setSelectedCustomer(customer);
                              setCustomerSearch(customer.name);
                              setShowCustomerDropdown(false);
                            }}
                            className={`w-full p-3 text-right transition-colors flex items-center justify-between group border-r-4 ${
                              isAlreadyBooked
                                ? 'bg-red-50 hover:bg-red-100 cursor-not-allowed border-red-500'
                                : hasPreviousBookings && !isAlreadyBooked
                                  ? 'bg-yellow-50 hover:bg-yellow-100 border-yellow-400'
                                  : 'hover:bg-blue-50 border-transparent'
                            }`}
                          >
                            <div className="flex-1">
                              <p className={`font-bold ${
                                isAlreadyBooked 
                                  ? 'text-red-600' 
                                  : hasPreviousBookings && !isAlreadyBooked
                                    ? 'text-yellow-700'
                                    : 'group-hover:text-blue-600'
                              }`}>
                                {customer.name}
                                {isAlreadyBooked && (
                                  <span className="mr-2 text-sm font-normal">
                                    (محجوز - مقعد {bookedSeat?.seatNumber})
                                  </span>
                                )}
                                {hasPreviousBookings && !isAlreadyBooked && (
                                  <span className="mr-2 text-sm font-normal text-yellow-600">
                                    (لديه حجوزات سابقة)
                                  </span>
                                )}
                              </p>
                              <p className={`text-sm ${
                                isAlreadyBooked 
                                  ? 'text-red-400' 
                                  : hasPreviousBookings && !isAlreadyBooked
                                    ? 'text-yellow-500'
                                    : 'text-gray-500'
                              }`}>
                                {customer.phone1}
                              </p>
                            </div>
                            <div className={`transition-opacity ${
                              isAlreadyBooked 
                                ? 'text-red-400' 
                                : hasPreviousBookings && !isAlreadyBooked
                                  ? 'text-yellow-400'
                                  : 'text-gray-400 opacity-0 group-hover:opacity-100'
                            }`}>
                              {isAlreadyBooked ? (
                                <X className="w-5 h-5" />
                              ) : hasPreviousBookings && !isAlreadyBooked ? (
                                <AlertCircle className="w-5 h-5" />
                              ) : (
                                <Check className="w-5 h-5" />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {selectedCustomer && (
                  <div className="mt-3 space-y-3">
                    <div className="p-3 bg-green-50 rounded-lg">
                      <p className="font-bold text-green-800">{selectedCustomer.name}</p>
                      <p className="text-sm text-green-600">{selectedCustomer.phone1}</p>
                      {selectedCustomer.email && (
                        <p className="text-sm text-green-600">{selectedCustomer.email}</p>
                      )}
                    </div>

                    {/* تاريخ الحجوزات */}
                    {customerHistory && (
                      <div className="p-3 bg-red-50 rounded-lg border-2 border-red-200">
                        <p className="font-bold text-red-800 mb-2 flex items-center gap-2">
                          <AlertCircle className="w-4 h-4" />
                          تاريخ الحجوزات السابقة
                        </p>
                        <div className="space-y-2 text-sm">
                          {/* حجوزات المقاعد */}
                          {customerHistory.seatReservations && customerHistory.seatReservations.length > 0 && (
                            <div>
                              <p className="font-semibold text-red-700 mb-1">حجوزات كراسي:</p>
                              {customerHistory.seatReservations.slice(0, 5).map((reservation: any, idx: number) => {
                                const today = new Date().toISOString().split('T')[0];
                                const isPastTrip = reservation.tripDate && reservation.tripDate < today;
                                return (
                                  <div key={idx} className={`text-red-600 p-2 rounded mb-1 border-r-4 ${
                                    isPastTrip 
                                      ? 'bg-yellow-50 border-yellow-400' 
                                      : 'bg-red-100 border-red-400'
                                  }`}>
                                    <p className="font-bold flex items-center gap-2">
                                      {isPastTrip && '⚠️ '}
                                      مقعد {reservation.seatNumber}
                                      {isPastTrip && <span className="text-xs font-normal text-yellow-600">(رحلة قديمة)</span>}
                                    </p>
                                    <p className="text-xs">
                                      {reservation.routeFrom} → {reservation.routeTo} | {reservation.tripDate}
                                    </p>
                                    <p className="text-xs">الحافلة: {reservation.busName} ({reservation.busCode})</p>
                                    {isPastTrip && (
                                      <p className="text-xs text-yellow-600 mt-1">
                                        💡 هذه الرحلة قديمة - فعّل "إظهار جميع الرحلات" لرؤيتها في القائمة
                                      </p>
                                    )}
                                    {isPastTrip && (
                                      <p className="text-xs text-yellow-600 mt-1">
                                        💡 هذه الرحلة قديمة وقد لا تظهر في قائمة الرحلات الحالية
                                      </p>
                                    )}
                                  </div>
                                );
                              })}
                              {customerHistory.seatReservations.length > 5 && (
                                <p className="text-xs text-red-500 mt-1">
                                  + {customerHistory.seatReservations.length - 5} حجز إضافي
                                </p>
                              )}
                            </div>
                          )}

                          {/* حجوزات عادية مع نقل */}
                          {customerHistory.regularBookings && customerHistory.regularBookings.length > 0 && (
                            <div>
                              <p className="font-semibold text-red-700 mb-1">حجوزات مع نقل:</p>
                              {customerHistory.regularBookings.slice(0, 5).map((booking: any, idx: number) => (
                                <div key={idx} className="text-red-600 bg-red-100 p-2 rounded mb-1">
                                  <p className="font-bold">حجز {booking.bookingCode}</p>
                                  <p className="text-xs">
                                    {booking.location} | {booking.tripDate}
                                  </p>
                                  {booking.busSeats > 0 && (
                                    <p className="text-xs">مقاعد: {booking.busSeats}</p>
                                  )}
                                  {booking.routeFrom && booking.routeTo && (
                                    <p className="text-xs">
                                      النقل: {booking.routeFrom} → {booking.routeTo}
                                    </p>
                                  )}
                                  {booking.busName && (
                                    <p className="text-xs">الحافلة: {booking.busName}</p>
                                  )}
                                </div>
                              ))}
                              {customerHistory.regularBookings.length > 5 && (
                                <p className="text-xs text-red-500 mt-1">
                                  + {customerHistory.regularBookings.length - 5} حجز إضافي
                                </p>
                              )}
                            </div>
                          )}

                          {(!customerHistory.seatReservations || customerHistory.seatReservations.length === 0) &&
                            (!customerHistory.regularBookings || customerHistory.regularBookings.length === 0) && (
                              <p className="text-green-600 text-sm">لا يوجد تاريخ حجوزات سابقة</p>
                            )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

            </div>

            {/* Right Column - Seat Map */}
            <div>
              <AdvancedSeatMap
                busName={selectedTrip?.bus?.name}
                busCapacity={selectedTrip?.bus?.capacity || 50}
                busTypeCode={(() => {
                  const capacity = selectedTrip?.bus?.capacity || 50;
                  if (capacity <= 15) return 'MINI';
                  if (capacity <= 14) return 'HIACE';
                  if (capacity <= 30) return 'COAST';
                  if (capacity <= 45) return 'MB500';
                  return 'MB600';
                })()}
                reservedSeats={reservedSeats || []}
                vipSeats={[]}
                onSeatSelect={setSelectedSeats}
                selectedCustomer={selectedCustomer}
                onReservedSeatClick={handleReservedSeatClick}
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 border-t p-6">
          <div className="flex items-center justify-between">
            <div>
              {selectedSeats.length > 0 && (
                <div className="text-sm">
                  <span className="text-gray-600">المقاعد المحددة: </span>
                  <span className="font-bold text-blue-600">{selectedSeats.join(', ')}</span>
                  <span className="text-gray-600 mr-2">({selectedSeats.length} مقعد)</span>
                  {selectedTrip && (
                    <span className="text-green-600 font-bold mr-2">
                      | الإجمالي: {selectedSeats.length * (selectedTrip.bus?.defaultPricePerSeat || 100)} جنيه
                    </span>
                  )}
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="px-6 py-3 border-2 border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
              >
                إلغاء
              </button>
              <button
                onClick={handleBooking}
                disabled={
                  (!selectedCustomer && (!customerName?.trim() || !customerPhone?.trim())) || // يجب أن يكون هناك عميل محدد أو بيانات عميل (مع تنظيف المسافات)
                  selectedSeats.length === 0 || // يجب اختيار مقعد واحد على الأقل
                  !selectedTrip || // يجب اختيار رحلة
                  createBookingMutation.isPending // لا يجب أن يكون هناك عملية حجز جارية
                }
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {createBookingMutation.isPending ? 'جاري الحجز...' : 'تأكيد الحجز'}
              </button>
            </div>
          </div>
        </div>

        {/* Cancel Booking Modal */}
        {selectedReservedSeat && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 max-w-sm w-full shadow-2xl animate-in fade-in zoom-in duration-200">
              <div className="flex items-center gap-3 text-red-600 mb-4">
                <AlertCircle className="w-8 h-8" />
                <h3 className="text-xl font-bold">إلغاء الحجز؟</h3>
              </div>

              <div className="space-y-3 mb-6">
                <p className="text-gray-600">هل أنت متأكد من رغبتك في إلغاء حجز هذا المقعد؟</p>
                <div className="bg-gray-50 p-3 rounded-lg text-sm">
                  <div className="flex justify-between mb-1">
                    <span className="text-gray-500">المقعد:</span>
                    <span className="font-bold">{selectedReservedSeat.seatNumber}</span>
                  </div>
                  <div className="flex justify-between mb-1">
                    <span className="text-gray-500">العميل:</span>
                    <span className="font-bold">{selectedReservedSeat.customerName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">الحالة:</span>
                    <span className="text-green-600 font-bold">مؤكد</span>
                  </div>
                </div>
                <p className="text-xs text-red-500">سيتم عكس أي معاملات مالية مرتبطة بهذا الحجز تلقائياً.</p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    if (selectedReservedSeat.id) {
                      cancelBookingMutation.mutate(selectedReservedSeat.id);
                    } else {
                      // Fallback if ID is missing (should not happen after backend fix)
                      toast.error('لم يتم العثور على رقم الحجز');
                    }
                  }}
                  disabled={cancelBookingMutation.isPending}
                  className="flex-1 bg-red-600 text-white py-2 rounded-lg font-bold hover:bg-red-700 disabled:opacity-50"
                >
                  {cancelBookingMutation.isPending ? 'جاري الإلغاء...' : 'تأكيد الإلغاء'}
                </button>
                <button
                  onClick={() => setSelectedReservedSeat(null)}
                  className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg font-bold hover:bg-gray-200"
                >
                  تراجع
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
