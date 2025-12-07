import { useState, useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { X, Users, Building2, Briefcase, User, AlertCircle, Check, Ticket } from 'lucide-react';
import { useAuthStore } from '@/store/auth';
import { CompanyAutocomplete } from '@/components/CompanyAutocomplete';
import { BusSeatMap } from '@/components/buses/BusSeatMap';

interface BookingFormProps {
  booking?: any;
  onClose: () => void;
}

export const BookingForm = ({ booking, onClose }: BookingFormProps) => {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  // Form state - جميع الحقول المطلوبة
  const [formData, setFormData] = useState({
    customerName: '',
    customerPhone1: '',
    customerPhone2: '',
    employeeId: user?.id || 0,
    partnerId: undefined as number | undefined,
    partnerName: '', // اسم الشريك (إدخال يدوي)
    companyId: undefined as number | undefined, // للـ B2B bookings
    companyName: '', // اسم الشركة الجديدة (إذا كانت manual)
    isB2B: false, // نوع الحجز: B2B أو عادي
    responsiblePersonId: undefined as number | undefined, // مسؤول التنفيذ
    responsiblePersonName: '', // اسم مسؤول التنفيذ (إدخال يدوي)
    packageId: undefined as number | undefined,
    tripDate: '',
    location: '',
    hotelId: undefined as number | undefined,
    customHotelName: '', // فندق يدوي
    nights: 1,
    adultsCount: 1,
    childrenCount: 0,
    basePricePp: 0,
    childPrice: 0,
    roomsCount: 1,
    discountAmount: 0,
    paidAmount: 0,
    paymentMethodId: undefined as number | undefined,
    busCollection: 0,
    expensesTotal: 0,
    expensesDetails: '',
    status: 'pending' as const,
    notes: '',
    roomType: '' as string, // للتوافق مع النظام القديم
    boardType: '' as string, // للتوافق مع النظام القديم
    rooms: [] as Array<{ id?: number; roomType: string; boardType: string }>, // قائمة الغرف المتعددة
    // حقول حجز الكرسي الخاص
    busTripId: undefined as number | undefined, // رحلة الباص المحددة
    selectedSeatNumber: '' as string, // رقم المقعد المحدد
    seatPrice: 0 as number, // سعر المقعد
  });

  // State for UI
  const [showOperationParties, setShowOperationParties] = useState(false);
  const [showOperationPartiesTab, setShowOperationPartiesTab] = useState(false);
  
  // Separate state for isB2B to ensure it updates correctly
  const [isB2B, setIsB2B] = useState(false);
  
  // معلومات الحجز الأساسي المعلقة (يتم إرسالها للمحاسب عند الضغط على "تحويل")
  const [pendingBookingTransfer, setPendingBookingTransfer] = useState<{
    bookingId: number;
    bookingCode: string;
    amount: number;
  } | null>(null);
  
  // معلومات الكرسي المعلق (يتم إرسالها للمحاسب عند الضغط على "تحويل")
  const [pendingSeatTransfer, setPendingSeatTransfer] = useState<{
    reservationId: number;
    seatNumber: string;
    amount: number;
    tripInfo: {
      routeFrom: string;
      routeTo: string;
      tripDate: string;
    };
  } | null>(null);
  
  // State لحفظ معلومات الرحلة المحددة والمقاعد المتاحة
  const [selectedTripDetails, setSelectedTripDetails] = useState<any>(null);
  const [availableSeats, setAvailableSeats] = useState<string[]>([]);
  const [reservedSeats, setReservedSeats] = useState<string[]>([]);
  
  // Track last booking ID to prevent unnecessary updates
  const lastBookingIdRef = useRef<number | undefined>(undefined);
  
  // Debug: Monitor isB2B changes
  useEffect(() => {
    console.log('📊 isB2B changed to:', isB2B);
  }, [isB2B]);

  // Load data from existing booking
  // Only run when booking ID actually changes (not on every render)
  useEffect(() => {
    const currentBookingId = booking?.booking?.id;
    
    // Only load data if booking exists and has an ID AND it's different from last time
    if (currentBookingId && currentBookingId !== lastBookingIdRef.current) {
      lastBookingIdRef.current = currentBookingId;
      
      // إذا كان الحجز موجوداً وله partnerId أو companyId، نعرض أطراف العملية تلقائياً
      const hasPartnerOrCompany = booking.booking.partnerId || booking.booking.companyId || booking.partner?.name;
      if (hasPartnerOrCompany) {
        setShowOperationParties(true);
        setShowOperationPartiesTab(true);
      }
      const bookingIsB2B = !!booking.booking.companyId || !!booking.company?.id;
      // Only update isB2B if booking actually exists
      setIsB2B(bookingIsB2B);
      setFormData({
        customerName: booking.customer?.name || '',
        customerPhone1: booking.customer?.phone1 || '',
        customerPhone2: booking.customer?.phone2 || '',
        employeeId: booking.booking.employeeId || user?.id || 0,
        partnerId: booking.booking.partnerId,
        partnerName: booking.partner?.name || '',
        companyId: booking.booking.companyId,
        busTripId: booking.booking.busTripId,
        selectedSeatNumber: '',
        seatPrice: 0,
        companyName: booking.partner?.name || booking.company?.name || '',
        isB2B: bookingIsB2B,
        responsiblePersonId: booking.booking.responsiblePersonId || undefined,
        responsiblePersonName: booking.responsiblePerson?.name || '',
        packageId: booking.booking.packageId,
        tripDate: booking.booking.tripDate || '',
        location: booking.booking.location || '',
        hotelId: booking.booking.hotelId,
        customHotelName: booking.booking.customHotelName || '',
        nights: booking.booking.nights || 1,
        adultsCount: booking.booking.adultsCount || 1,
        childrenCount: booking.booking.childrenCount || 0,
        basePricePp: booking.booking.basePricePp || 0,
        childPrice: booking.booking.childPrice || 0,
        roomsCount: booking.booking.roomsCount || 1,
        discountAmount: booking.booking.discountAmount || 0,
        paidAmount: booking.booking.paidAmount || 0,
        paymentMethodId: booking.booking.paymentMethodId,
        busCollection: booking.booking.busCollection || 0,
        expensesTotal: booking.booking.expensesTotal || 0,
        expensesDetails: booking.booking.expensesDetails || '',
        status: booking.booking.status || 'pending',
        notes: booking.booking.notes || '',
        roomType: booking.booking.roomType || '',
        boardType: booking.booking.boardType || '',
        rooms: booking.rooms || (booking.booking.roomType ? [{ roomType: booking.booking.roomType, boardType: booking.booking.boardType || '' }] : []),
      });
    } else if (!currentBookingId && lastBookingIdRef.current !== undefined) {
      // Booking was removed (closed), reset the ref but don't reset isB2B
      lastBookingIdRef.current = undefined;
    }
    // Don't reset form when no booking - let user control it (preserve isB2B state)
  }, [booking?.booking?.id, user?.id]); // Only run when booking ID or user ID changes

  // Fetch hotels (old system)
  const { data: hotels } = useQuery({
    queryKey: ['hotels'],
    queryFn: async () => {
      try {
        const response = await api.get('/hotels');
        return response.data.data || [];
      } catch (error) {
        return [];
      }
    },
  });

  // Fetch managed hotels (new hotel management system)
  const { data: managedHotelsData } = useQuery({
    queryKey: ['hotel-management-companies'],
    queryFn: async () => {
      try {
        const response = await api.get('/hotel-management/companies');
        const companies = response.data.data || [];
        // Flatten all hotels from all companies
        const allHotels: any[] = [];
        companies.forEach((company: any) => {
          if (company.hotels && company.hotels.length > 0) {
            company.hotels.forEach((hotel: any) => {
              allHotels.push({
                ...hotel,
                companyName: company.name,
                source: 'managed',
              });
            });
          }
        });
        return allHotels;
      } catch (error) {
        return [];
      }
    },
  });

  const { data: packages } = useQuery({
    queryKey: ['packages'],
    queryFn: async () => {
      const response = await api.get('/packages', { params: { active: 'true' } });
      return response.data.data;
    },
  });

  const { data: partners } = useQuery({
    queryKey: ['partners'],
    queryFn: async () => {
      const response = await api.get('/partners');
      return response.data.data;
    },
  });

  // Fetch payment methods (NEW)
  const { data: paymentMethods } = useQuery({
    queryKey: ['paymentMethodsActive'],
    queryFn: async () => {
      const response = await api.get('/payment-methods', { params: { active: 'true' } });
      return response.data.data;
    },
  });

  // Fetch users for responsible person dropdown
  const { data: usersData } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const response = await api.get('/system/users');
      return response.data.data || [];
    },
  });

  // جلب الرحلات المتاحة (مرشحة حسب تاريخ الرحلة)
  const { data: busTrips, isLoading: isLoadingTrips } = useQuery({
    queryKey: ['bus-trips-for-booking', formData.tripDate],
    queryFn: async () => {
      if (!formData.tripDate) {
        console.log('⚠️ No trip date specified, returning empty array');
        return [];
      }
      try {
        console.log(`🔍 Fetching bus trips for date: ${formData.tripDate}`);
        const response = await api.get('/buses/trips', { 
          params: { 
            date: formData.tripDate, // إرسال التاريخ للـ API للتصفية من قاعدة البيانات
            upcoming: 'true' // فقط الرحلات القادمة
          } 
        });
        const trips = response.data.data || [];
        console.log(`✅ Received ${trips.length} trips from API for date ${formData.tripDate}`);
        
        // Log trip details for debugging
        if (trips.length > 0) {
          console.log('📋 Trip details:', trips.map((t: any) => ({
            id: t.trip?.id,
            route: `${t.trip?.routeFrom} → ${t.trip?.routeTo}`,
            date: t.trip?.tripDate,
            bus: t.bus?.name,
            capacity: t.bus?.capacity
          })));
        } else {
          console.log('⚠️ No trips found for this date. Available trips might be in different dates.');
        }
        
        return trips;
      } catch (error: any) {
        console.error('❌ Error fetching bus trips:', error);
        console.error('Error response:', error.response?.data);
        toast.error(`فشل جلب الرحلات: ${error.response?.data?.error || error.message}`);
        return [];
      }
    },
    enabled: !!formData.tripDate,
    staleTime: 30000, // Cache for 30 seconds
  });

  // جلب المقاعد المحجوزة للرحلة المحددة مع معلومات العملاء
  const { data: reservedSeatsData } = useQuery({
    queryKey: ['reserved-seats-details', formData.busTripId],
    queryFn: async () => {
      if (!formData.busTripId) return [];
      try {
        const response = await api.get(`/buses/trips/${formData.busTripId}/seats`);
        const reserved = response.data.data || [];
        const confirmedReservations = reserved
          .filter((s: any) => s.status === 'confirmed')
          .map((s: any) => ({
            seatNumber: s.seatNumber,
            customerId: s.customerId,
            customerName: s.customerName || 'غير محدد', // API يعيد customerName مباشرة
          }));
        
        const reservedNumbers = confirmedReservations.map((s: any) => s.seatNumber);
        setReservedSeats(reservedNumbers);
        
        console.log(`✅ Loaded ${confirmedReservations.length} reserved seats for trip ${formData.busTripId}`);
        if (confirmedReservations.length > 0) {
          console.log('📋 Reserved seats:', confirmedReservations.map((s: any) => ({
            seat: s.seatNumber,
            customer: s.customerName
          })));
        }
        return confirmedReservations;
      } catch (error) {
        console.error('Error fetching reserved seats:', error);
        return [];
      }
    },
    enabled: !!formData.busTripId,
  });

  // دالة لتحديد نوع الحافلة من الاسم أو السعة
  const determineBusType = (busName: string, capacity: number): 'mercedes' | 'coaster' | 'hiace' | 'minibus' => {
    const nameLower = busName.toLowerCase();
    
    // تحديد النوع من الاسم
    if (nameLower.includes('mercedes') || nameLower.includes('مرسيدس')) {
      if (capacity >= 45) return 'mercedes';
      return 'mercedes';
    }
    if (nameLower.includes('coaster') || nameLower.includes('كوستر')) {
      return 'coaster';
    }
    if (nameLower.includes('hiace') || nameLower.includes('هايس') || nameLower.includes('هايسي')) {
      return 'hiace';
    }
    if (nameLower.includes('mini') || nameLower.includes('ميني')) {
      return 'minibus';
    }
    
    // تحديد النوع من السعة إذا لم يتم التعرف من الاسم
    if (capacity >= 45) return 'mercedes';
    if (capacity >= 25 && capacity < 45) return 'coaster';
    if (capacity >= 10 && capacity < 25) return 'hiace';
    return 'minibus';
  };

  // تحديث معلومات الرحلة المحددة والمقاعد المتاحة
  useEffect(() => {
    if (formData.busTripId && busTrips) {
      const trip = busTrips.find((item: any) => item.trip?.id === formData.busTripId);
      if (trip) {
        setSelectedTripDetails(trip);
        // حساب المقاعد المتاحة
        const busCapacity = trip.bus?.capacity || 0;
        const allSeats = Array.from({ length: busCapacity }, (_, i) => String(i + 1));
        const available = allSeats.filter(seat => !reservedSeats.includes(seat));
        setAvailableSeats(available);
        
        // تعيين السعر الافتراضي إذا لم يكن محدداً
        if (formData.seatPrice === 0 && trip.bus?.defaultPricePerSeat) {
          setFormData(prev => ({ ...prev, seatPrice: trip.bus.defaultPricePerSeat }));
        }
      }
    } else {
      setSelectedTripDetails(null);
      setAvailableSeats([]);
    }
  }, [formData.busTripId, busTrips, reservedSeats]);

  // Calculate totals automatically
  const calculateTotal = () => {
    const adultsTotal = formData.adultsCount * formData.basePricePp;
    const childrenTotal = formData.childrenCount * formData.childPrice;
    return adultsTotal + childrenTotal - formData.discountAmount;
  };

  const totalPrice = calculateTotal();
  const remainingAmount = totalPrice - formData.paidAmount;

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      try {
        // معالجة hotelId - إذا كان من نظام إدارة الفنادق (managed-)
        let processedHotelId = data.hotelId;
        let processedCustomHotelName = data.customHotelName;
        
        if (typeof data.hotelId === 'string' && data.hotelId.startsWith('managed-')) {
          // استخراج ID الفندق من managedHotels
          const managedHotelId = data.hotelId.replace('managed-', '');
          const managedHotel = managedHotelsData?.find((h: any) => h.id === parseInt(managedHotelId));
          if (managedHotel) {
            // استخدام اسم الفندق كـ customHotelName
            processedCustomHotelName = `${managedHotel.name} (${managedHotel.companyName})`;
            processedHotelId = undefined; // لا نستخدم hotelId من النظام القديم
          }
        }
        
        // إضافة بيانات أطراف العملية والغرف المتعددة إلى البيانات المرسلة
        const payload = {
          ...data,
          hotelId: processedHotelId,
          customHotelName: processedCustomHotelName || data.customHotelName,
          // تحديث عدد الغرف بناءً على قائمة الغرف
          roomsCount: formData.rooms.length || data.roomsCount || 1,
          // إرسال قائمة الغرف المتعددة
          rooms: formData.rooms.length > 0 ? formData.rooms : (data.roomType ? [{ roomType: data.roomType, boardType: data.boardType || '' }] : []),
          // إزالة حقول النقل (تم نقلها لزر "حجز كرسي خاص")
          baseBusSeats: 0,
          baseBusSeatPrice: 0,
          extraBusSeats: 0,
          extraBusSeatPrice: 0,
          // إذا كان B2B، نرسل companyId و companyName
          ...(isB2B && formData.companyId ? { companyId: formData.companyId } : {}),
          ...(isB2B && formData.companyName && !formData.companyId ? { companyName: formData.companyName } : {}),
          // إذا لم يكن B2B، نرسل partnerId أو partnerName
          ...(!isB2B && formData.partnerId ? { partnerId: formData.partnerId } : {}),
          ...(!isB2B && formData.partnerName && !formData.partnerId ? { partnerName: formData.partnerName } : {}),
          // مسؤول التنفيذ - نرسل ID أو Name
          ...(formData.responsiblePersonId ? { responsiblePersonId: formData.responsiblePersonId } : {}),
          ...(formData.responsiblePersonName && !formData.responsiblePersonId ? { responsiblePersonName: formData.responsiblePersonName } : {}),
        };
        
        if (booking?.booking?.id) {
          console.log('📝 Updating booking:', booking.booking.id, 'Data:', JSON.stringify(payload, null, 2));
          return await api.put(`/bookings/${booking.booking.id}`, payload);
        }
        console.log('📝 Creating new booking. Data:', JSON.stringify(payload, null, 2));
        return await api.post('/bookings', payload);
      } catch (error: any) {
        console.error('❌ Booking save error:', error.response?.data || error.message);
        throw error;
      }
    },
    onSuccess: async (res) => {
      const bookingId = res.data.data?.id || res.data.id;
      const bookingData = res.data.data || res.data;
      const bookingCode = bookingData.bookingCode || `B-${bookingId}`;
      
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['transport-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['bus-reservations-all'] });
      
      // ✅ حجز الكرسي تلقائياً إذا كان هناك رحلة ومقعد محددين
      if (formData.busTripId && formData.selectedSeatNumber && bookingId) {
        try {
          // التحقق من أن المقعد متاح
          if (reservedSeats.includes(formData.selectedSeatNumber)) {
            toast.error(`المقعد ${formData.selectedSeatNumber} محجوز بالفعل`);
          } else {
            // إنشاء حجز المقعد
            const seatResponse = await api.post('/buses/bookings', {
              customerId: bookingData.customerId,
              customerName: formData.customerName,
              customerPhone: formData.customerPhone1,
              busTripId: formData.busTripId,
              seats: [formData.selectedSeatNumber],
              pricePerSeat: formData.seatPrice || selectedTripDetails?.bus?.defaultPricePerSeat || 100,
              bookingId: bookingId, // ربط الكرسي بالحجز الأساسي
              bookingSystem: 'booking_form',
            });

            const reservation = Array.isArray(seatResponse.data.data) 
              ? seatResponse.data.data[0]
              : seatResponse.data.data;

            if (reservation) {
              // حفظ معلومات الكرسي المعلق للتحويل
              if (formData.seatPrice > 0) {
                setPendingSeatTransfer({
                  reservationId: reservation.id,
                  seatNumber: formData.selectedSeatNumber,
                  amount: formData.seatPrice || selectedTripDetails?.bus?.defaultPricePerSeat || 100,
                  tripInfo: {
                    routeFrom: selectedTripDetails?.trip?.routeFrom || '',
                    routeTo: selectedTripDetails?.trip?.routeTo || '',
                    tripDate: selectedTripDetails?.trip?.tripDate || formData.tripDate,
                  },
                });
              }

              toast.success(`✅ تم حجز المقعد ${formData.selectedSeatNumber} بنجاح`);
            }
          }
        } catch (seatError: any) {
          console.error('فشل حجز المقعد:', seatError);
          toast.error(`فشل حجز المقعد: ${seatError.response?.data?.error || seatError.message}`);
        }
      }

      // ✅ حفظ معلومات الحجز الأساسي المعلقة (إذا كان هناك مبلغ مدفوع)
      if (formData.paidAmount > 0 && bookingId) {
        setPendingBookingTransfer({
          bookingId,
          bookingCode,
          amount: formData.paidAmount,
        });
      }
      
      toast.success(booking ? 'تم تحديث الحجز بنجاح' : 'تم إنشاء الحجز بنجاح');
      
      // لا نغلق الفورم إذا كان هناك تحويلات معلقة
      if (formData.paidAmount === 0 && !pendingSeatTransfer) {
        onClose();
      } else {
        toast('💡 اضغط على زر "تحويل" لإرسال المبالغ المدفوعة للمحاسب', { icon: '💡' });
      }
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.response?.data?.error || 'فشل حفظ الحجز';
      console.error('❌ Save mutation error:', {
        status: error.response?.status,
        data: error.response?.data,
        message: errorMessage,
      });
      toast.error(errorMessage);
    },
  });

  // Strong validation
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Customer validation
    if (!formData.customerName.trim()) {
      newErrors.customerName = 'اسم العميل مطلوب';
    } else if (formData.customerName.trim().length < 3) {
      newErrors.customerName = 'اسم العميل يجب أن يكون 3 أحرف على الأقل';
    }

    if (!formData.customerPhone1.trim()) {
      newErrors.customerPhone1 = 'رقم الهاتف مطلوب';
    } else if (!/^01[0-2,5]\d{8}$/.test(formData.customerPhone1.trim())) {
      newErrors.customerPhone1 = 'رقم هاتف مصري غير صحيح';
    }

    // Trip validation
    if (!formData.tripDate) {
      newErrors.tripDate = 'تاريخ الرحلة مطلوب';
    } else {
      const tripDate = new Date(formData.tripDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (tripDate < today) {
        newErrors.tripDate = 'تاريخ الرحلة يجب أن يكون في المستقبل';
      }
    }

    if (!formData.location.trim()) {
      newErrors.location = 'الموقع مطلوب';
    }

    if (formData.nights < 1 || formData.nights > 90) {
      newErrors.nights = 'عدد الليالي يجب أن يكون بين 1 و 90';
    }

    // Counts validation
    if (formData.adultsCount < 1) {
      newErrors.adultsCount = 'يجب وجود شخص بالغ واحد على الأقل';
    } else if (formData.adultsCount > 50) {
      newErrors.adultsCount = 'عدد البالغين كبير جداً';
    }

    if (formData.childrenCount < 0 || formData.childrenCount > 50) {
      newErrors.childrenCount = 'عدد الأطفال غير صحيح';
    }

    if (formData.roomsCount < 1 || formData.roomsCount > 50) {
      newErrors.roomsCount = 'عدد الغرف يجب أن يكون بين 1 و 50';
    }

    // Price validation
    if (formData.basePricePp < 0) {
      newErrors.basePricePp = 'سعر الفرد لا يمكن أن يكون سالب';
    }

    if (formData.childPrice < 0) {
      newErrors.childPrice = 'سعر الطفل لا يمكن أن يكون سالب';
    }


    // Financial validation
    if (formData.discountAmount < 0) {
      newErrors.discountAmount = 'الخصم لا يمكن أن يكون سالب';
    } else if (formData.discountAmount > totalPrice) {
      newErrors.discountAmount = 'الخصم أكبر من الإجمالي';
    }

    if (formData.paidAmount < 0) {
      newErrors.paidAmount = 'المبلغ المدفوع لا يمكن أن يكون سالب';
    } else if (formData.paidAmount > totalPrice) {
      newErrors.paidAmount = 'المبلغ المدفوع أكبر من الإجمالي';
    }

    if (totalPrice < 0) {
      newErrors.totalPrice = 'إجمالي السعر لا يمكن أن يكون سالب';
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

    if (totalPrice <= 0) {
      toast.error('إجمالي السعر يجب أن يكون أكبر من صفر');
      return;
    }

    saveMutation.mutate(formData);
  };

  const handlePackageSelect = (packageId: number) => {
    const pkg = packages?.find((p: any) => p.package.id === packageId);
    if (pkg) {
      setFormData({
        ...formData,
        packageId,
        location: pkg.package.city,
        nights: pkg.package.nights,
        basePricePp: pkg.package.basePricePerPerson,
        hotelId: pkg.package.hotelId,
      });
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold">
            {booking ? 'تعديل الحجز' : 'حجز جديد'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* بيانات العميل */}
          <div className="border-b pb-4">
            <h3 className="text-lg font-bold mb-4">بيانات العميل</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">اسم العميل *</label>
                <input
                  type="text"
                  required
                  value={formData.customerName}
                  onChange={(e) => {
                    setFormData({ ...formData, customerName: e.target.value });
                    if (errors.customerName) {
                      setErrors({ ...errors, customerName: '' });
                    }
                  }}
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 ${
                    errors.customerName ? 'border-red-500' : ''
                  }`}
                />
                {errors.customerName && (
                  <p className="text-red-500 text-xs mt-1">{errors.customerName}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">تليفون 1 *</label>
                <input
                  type="tel"
                  required
                  value={formData.customerPhone1}
                  onChange={(e) => {
                    setFormData({ ...formData, customerPhone1: e.target.value });
                    if (errors.customerPhone1) {
                      setErrors({ ...errors, customerPhone1: '' });
                    }
                  }}
                  placeholder="01xxxxxxxxx"
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 ${
                    errors.customerPhone1 ? 'border-red-500' : ''
                  }`}
                />
                {errors.customerPhone1 && (
                  <p className="text-red-500 text-xs mt-1">{errors.customerPhone1}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">تليفون 2</label>
                <input
                  type="tel"
                  value={formData.customerPhone2}
                  onChange={(e) =>
                    setFormData({ ...formData, customerPhone2: e.target.value })
                  }
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>
          </div>

          {/* تفاصيل الرحلة */}
          <div className="border-b pb-4">
            <h3 className="text-lg font-bold mb-4">تفاصيل الرحلة</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">الباكيدج</label>
                <select
                  value={formData.packageId || ''}
                  onChange={(e) => handlePackageSelect(Number(e.target.value))}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                >
                  <option value="">اختر باكيدج</option>
                  {packages?.map((pkg: any) => (
                    <option key={pkg.package.id} value={pkg.package.id}>
                      {pkg.package.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">تاريخ الرحلة *</label>
                <input
                  type="date"
                  required
                  value={formData.tripDate}
                  onChange={(e) =>
                    setFormData({ ...formData, tripDate: e.target.value })
                  }
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">الموقع *</label>
                <input
                  type="text"
                  required
                  value={formData.location}
                  onChange={(e) =>
                    setFormData({ ...formData, location: e.target.value })
                  }
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  الفندق {formData.customHotelName && '(معطل - تم اختيار فندق يدوي)'}
                </label>
                <select
                  value={formData.hotelId || ''}
                  onChange={(e) => {
                    const hotelId = e.target.value ? Number(e.target.value) : undefined;
                    setFormData({ 
                      ...formData, 
                      hotelId,
                      customHotelName: hotelId ? '' : formData.customHotelName // مسح اليدوي إذا اختار من القائمة
                    });
                  }}
                  disabled={!!formData.customHotelName} // معطل إذا كتب فندق يدوي
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 ${
                    formData.customHotelName ? 'bg-gray-100 cursor-not-allowed opacity-60' : ''
                  }`}
                >
                  <option value="">اختر فندق</option>
                  {/* Managed Hotels (New System) */}
                  {managedHotelsData && managedHotelsData.length > 0 && (
                    <optgroup label="فنادق إدارة (شاري، مجار، إلخ)">
                      {managedHotelsData.map((hotel: any) => (
                        <option key={`managed-${hotel.id}`} value={`managed-${hotel.id}`}>
                          {hotel.name} - {hotel.city} ({hotel.companyName})
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {/* Old Hotels System */}
                  {hotels && hotels.length > 0 && (
                    <optgroup label="الفنادق القديمة">
                      {hotels.map((h: any) => (
                        <option key={h.hotel.id} value={h.hotel.id}>
                          {h.hotel.name} - {h.hotel.city}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  فندق يدوي (اختياري)
                  {formData.hotelId && <span className="text-xs text-gray-500"> - سيتم تجاهله</span>}
                </label>
                <input
                  type="text"
                  value={formData.customHotelName}
                  onChange={(e) => {
                    const customName = e.target.value;
                    setFormData({ 
                      ...formData, 
                      customHotelName: customName,
                      hotelId: customName ? undefined : formData.hotelId // مسح القائمة إذا كتب يدوي
                    });
                  }}
                  placeholder="اكتب اسم الفندق يدوياً"
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  💡 إذا كتبت اسم فندق هنا، سيتم تعطيل القائمة أعلاه
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">عدد الليالي *</label>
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
            </div>
          </div>

          {/* الأفراد والأسعار */}
          <div className="border-b pb-4">
            <h3 className="text-lg font-bold mb-4">الأفراد والأسعار</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">عدد الأفراد *</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={formData.adultsCount}
                  onChange={(e) =>
                    setFormData({ ...formData, adultsCount: Number(e.target.value) })
                  }
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">سعر الفرد *</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={formData.basePricePp}
                  onChange={(e) =>
                    setFormData({ ...formData, basePricePp: Number(e.target.value) })
                  }
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">عدد الأطفال</label>
                <input
                  type="number"
                  min="0"
                  value={formData.childrenCount}
                  onChange={(e) =>
                    setFormData({ ...formData, childrenCount: Number(e.target.value) })
                  }
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">سعر الطفل</label>
                <input
                  type="number"
                  min="0"
                  value={formData.childPrice}
                  onChange={(e) =>
                    setFormData({ ...formData, childPrice: Number(e.target.value) })
                  }
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>
          </div>

          {/* الغرف - نظام متعدد */}
          <div className="border-b pb-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <Users className="w-5 h-5" />
                الغرف
              </h3>
              <button
                type="button"
                onClick={() => {
                  setFormData({
                    ...formData,
                    rooms: [
                      ...formData.rooms,
                      { roomType: '', boardType: '' }
                    ],
                    roomsCount: formData.rooms.length + 1, // تحديث عدد الغرف تلقائياً
                  });
                }}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
              >
                <span className="text-xl font-bold">+</span>
                إضافة غرفة
              </button>
            </div>
            
            {formData.rooms.length === 0 ? (
              <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                <p className="text-gray-500 mb-4">لا توجد غرف مضافة</p>
                <button
                  type="button"
                  onClick={() => {
                    setFormData({
                      ...formData,
                      rooms: [{ roomType: '', boardType: '' }],
                      roomsCount: 1,
                    });
                  }}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
                >
                  إضافة أول غرفة
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {formData.rooms.map((room, index) => (
                  <div key={index} className="bg-gray-50 p-4 rounded-lg border-2 border-gray-200">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-bold text-gray-700">غرفة {index + 1}</h4>
                      <button
                        type="button"
                        onClick={() => {
                          const newRooms = formData.rooms.filter((_, i) => i !== index);
                          setFormData({ 
                            ...formData, 
                            rooms: newRooms,
                            roomsCount: newRooms.length, // تحديث عدد الغرف تلقائياً
                          });
                        }}
                        className="text-red-600 hover:text-red-800 transition-colors"
                        title="حذف الغرفة"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-2">نوع الغرفة *</label>
                        <select
                          value={room.roomType}
                          onChange={(e) => {
                            const newRooms = [...formData.rooms];
                            newRooms[index].roomType = e.target.value;
                            setFormData({ ...formData, rooms: newRooms });
                          }}
                          required
                          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                        >
                          <option value="">-- اختر نوع الغرفة --</option>
                          <option value="single">سنجل</option>
                          <option value="double">دبل</option>
                          <option value="triple">تربل</option>
                          <option value="suite">جناح</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2">نوع الإقامة *</label>
                        <select
                          value={room.boardType}
                          onChange={(e) => {
                            const newRooms = [...formData.rooms];
                            newRooms[index].boardType = e.target.value;
                            setFormData({ ...formData, rooms: newRooms });
                          }}
                          required
                          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                        >
                          <option value="">-- اختر نوع الإقامة --</option>
                          <option value="full_board">فول بورد</option>
                          <option value="half_board">هاف بورد</option>
                          <option value="soft_all_inclusive">سوفت أول انكلوسف</option>
                          <option value="all_inclusive">أول انكلوسف</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            {/* حساب عدد الغرف تلقائياً */}
            {formData.rooms.length > 0 && (
              <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-sm text-blue-800 font-medium">
                  <strong>عدد الغرف:</strong> {formData.rooms.length} غرفة
                </p>
              </div>
            )}
          </div>

          {/* حجز كرسي خاص - حقول داخل الفورم */}
          <div className="border-b pb-4">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Ticket className="w-5 h-5" />
              حجز كرسي خاص (اختياري)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">الرحلة</label>
                <select
                  value={formData.busTripId || ''}
                  onChange={(e) => {
                    const tripId = e.target.value ? Number(e.target.value) : undefined;
                    const selectedTrip = busTrips?.find((t: any) => t.trip?.id === tripId);
                    setFormData({ 
                      ...formData, 
                      busTripId: tripId,
                      selectedSeatNumber: '', // إعادة تعيين المقعد عند تغيير الرحلة
                      seatPrice: selectedTrip?.bus?.defaultPricePerSeat || 0,
                    });
                  }}
                  disabled={isLoadingTrips || !formData.tripDate}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                >
                  <option value="">
                    {isLoadingTrips 
                      ? 'جاري جلب الرحلات...' 
                      : !formData.tripDate 
                        ? '-- يرجى تحديد تاريخ الرحلة أولاً --'
                        : '-- اختر رحلة --'}
                  </option>
                  {busTrips?.map((item: any) => (
                    <option key={item.trip.id} value={item.trip.id}>
                      {item.trip.routeFrom} → {item.trip.routeTo} | {item.bus?.name || 'غير محدد'} ({item.bus?.capacity || 0} مقعد)
                    </option>
                  ))}
                </select>
                {formData.tripDate && !isLoadingTrips && busTrips?.length === 0 && (
                  <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-800">
                    ⚠️ لا توجد رحلات متاحة في تاريخ {formData.tripDate}
                    <br />
                    <span className="text-gray-600">يرجى التحقق من وجود رحلات في هذا التاريخ أو اختيار تاريخ آخر</span>
                  </div>
                )}
                {isLoadingTrips && (
                  <p className="text-xs text-blue-600 mt-1">⏳ جاري جلب الرحلات...</p>
                )}
              </div>
              
              {formData.busTripId && selectedTripDetails && (
                <>
                  <div className="md:col-span-3">
                    <label className="block text-sm font-medium mb-2">اختر المقعد من الخريطة</label>
                    <div className="bg-white rounded-lg border-2 border-gray-200 p-4 max-h-[600px] overflow-y-auto">
                      <BusSeatMap
                        busType={determineBusType(
                          selectedTripDetails.bus?.name || '',
                          selectedTripDetails.bus?.capacity || 0
                        )}
                        capacity={selectedTripDetails.bus?.capacity || 0}
                        reservedSeats={reservedSeatsData || []}
                        onSeatSelect={(seats) => {
                          if (seats.length > 0) {
                            setFormData({ 
                              ...formData, 
                              selectedSeatNumber: seats[0], // استخدام أول مقعد محدد
                              seatPrice: formData.seatPrice || selectedTripDetails.bus?.defaultPricePerSeat || 0,
                            });
                          } else {
                            setFormData({ ...formData, selectedSeatNumber: '' });
                          }
                        }}
                        selectedCustomer={{
                          id: 0, // لا نحتاج ID للعميل في الفورم
                          name: formData.customerName || '',
                        }}
                      />
                    </div>
                    {selectedTripDetails && (
                      <div className="mt-2 flex items-center justify-between text-xs text-gray-600">
                        <span>
                          متاح: <strong className="text-green-600">{availableSeats.length}</strong> / 
                          إجمالي: <strong>{selectedTripDetails.bus?.capacity || 0}</strong>
                        </span>
                        {formData.selectedSeatNumber && (
                          <span className="text-blue-600 font-medium">
                            ✓ المقعد المحدد: {formData.selectedSeatNumber}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  
                  <div className="md:col-span-3">
                    <label className="block text-sm font-medium mb-2">سعر المقعد</label>
                    <input
                      type="number"
                      min="0"
                      value={formData.seatPrice}
                      onChange={(e) => setFormData({ ...formData, seatPrice: Number(e.target.value) })}
                      placeholder={selectedTripDetails?.bus?.defaultPricePerSeat ? `افتراضي: ${selectedTripDetails.bus.defaultPricePerSeat}` : '0'}
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                </>
              )}
            </div>
            
            {formData.busTripId && formData.selectedSeatNumber && (
              <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-sm font-medium text-blue-800">
                  ✅ سيتم حجز المقعد <strong>{formData.selectedSeatNumber}</strong> تلقائياً عند حفظ الحجز
                </p>
                {formData.seatPrice > 0 && (
                  <p className="text-xs text-blue-600 mt-1">
                    السعر: {formData.seatPrice} ج - سيتم إرساله للمحاسب عند الضغط على "تحويل"
                  </p>
                )}
              </div>
            )}
          </div>

          {/* زر تحديد أطراف العملية */}
          <div className="border-b pb-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowOperationParties(!showOperationParties);
                  if (!showOperationParties) {
                    setShowOperationPartiesTab(true);
                  }
                }}
                className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                <Building2 className="w-4 h-4" />
                {showOperationParties ? 'إخفاء' : 'تحديد'} أطراف العملية
              </button>
              {showOperationParties && (
                <button
                  type="button"
                  onClick={() => setShowOperationPartiesTab(!showOperationPartiesTab)}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Briefcase className="w-4 h-4" />
                  {showOperationPartiesTab ? 'إخفاء' : 'عرض'} تفاصيل أطراف العملية
                </button>
              )}
            </div>
          </div>

          {/* أطراف العملية */}
          {showOperationParties && (
            <div className="border-b pb-4 bg-purple-50 p-4 rounded-lg">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Building2 className="w-5 h-5" />
                أطراف العملية
              </h3>
              
              {/* نوع الحجز */}
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">نوع الحجز</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      console.log('🟢 Normal booking button clicked, current isB2B:', isB2B);
                      setIsB2B(false);
                      setFormData((prev) => ({
                        ...prev,
                        isB2B: false,
                        companyId: undefined,
                        companyName: '',
                        partnerId: prev.partnerId || undefined,
                        partnerName: prev.partnerName || '',
                      }));
                      console.log('🟢 After update, isB2B set to false');
                    }}
                    style={{
                      backgroundColor: !isB2B ? '#16a34a' : '#ffffff',
                      color: !isB2B ? '#ffffff' : '#374151',
                      border: !isB2B ? 'none' : '2px solid #d1d5db',
                      boxShadow: !isB2B ? '0 10px 15px -3px rgba(0, 0, 0, 0.1)' : 'none',
                    }}
                    className="flex-1 px-4 py-2 rounded-lg font-medium transition-colors hover:bg-opacity-90"
                  >
                    <User className="w-4 h-4 inline-block ml-2" />
                    حجز عادي (لنا)
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      console.log('🔵 B2B button clicked, current isB2B:', isB2B);
                      setIsB2B(true);
                      setFormData((prev) => ({
                        ...prev,
                        isB2B: true,
                        partnerId: undefined, // إلغاء الشريك عند اختيار B2B
                        partnerName: '', // إلغاء اسم الشريك
                        companyId: prev.companyId || undefined,
                        companyName: prev.companyName || '',
                      }));
                      console.log('🔵 After update, isB2B set to true');
                    }}
                    style={{
                      backgroundColor: isB2B ? '#2563eb' : '#ffffff',
                      color: isB2B ? '#ffffff' : '#374151',
                      border: isB2B ? 'none' : '2px solid #d1d5db',
                      boxShadow: isB2B ? '0 10px 15px -3px rgba(0, 0, 0, 0.1)' : 'none',
                    }}
                    className="flex-1 px-4 py-2 rounded-lg font-medium transition-colors hover:bg-opacity-90"
                  >
                    <Briefcase className="w-4 h-4 inline-block ml-2" />
                    حجز شركات (B2B)
                  </button>
                </div>
                {isB2B && (
                  <p className="text-xs text-blue-600 mt-2 flex items-center gap-1">
                    <Briefcase className="w-3 h-3" />
                    هذا الحجز سيتم ربطه بشركة (B2B) - يمكنك البحث عن شركة موجودة أو إدخال اسم شركة جديدة
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    {isB2B ? 'الشركة / الوكيل (صاحب العمل)' : 'صاحب العمل (شريك)'}
                    {isB2B && <span className="text-red-500 mr-1">*</span>}
                  </label>
                  {isB2B ? (
                    <div className="space-y-2">
                      {/* إدخال يدوي للشركة */}
                      <input
                        type="text"
                        value={formData.companyName}
                        onChange={(e) => {
                          setFormData({
                            ...formData,
                            companyName: e.target.value,
                            companyId: undefined,
                          });
                        }}
                        placeholder="اكتب اسم الشركة أو الوكيل..."
                        className="w-full px-4 py-2 border-2 border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-blue-50"
                      />
                      {formData.companyName && (
                        <p className="text-xs text-blue-600 mt-1 flex items-center gap-1">
                          <Briefcase className="w-3 h-3" />
                          سيتم حفظ "{formData.companyName}" كشركة/وكيل عند حفظ الحجز
                        </p>
                      )}
                      {/* خيار البحث عن شركة موجودة (اختياري) */}
                      <details className="mt-2">
                        <summary className="text-xs text-gray-600 cursor-pointer hover:text-blue-600">
                          أو ابحث عن شركة موجودة
                        </summary>
                        <div className="mt-2">
                          <CompanyAutocomplete
                            value={formData.companyId}
                            manualValue={formData.companyName}
                            onChange={(companyId, companyName) => {
                              setFormData((prev) => ({
                                ...prev,
                                companyId,
                                companyName: companyName || '',
                              }));
                            }}
                            placeholder="ابحث عن شركة موجودة..."
                            onTypeChange={(newIsB2B) => {
                              if (newIsB2B !== isB2B) {
                                setIsB2B(newIsB2B);
                                setFormData((prev) => ({ ...prev, isB2B: newIsB2B }));
                              }
                            }}
                          />
                        </div>
                      </details>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {/* إدخال يدوي للشريك */}
                      <input
                        type="text"
                        value={formData.partnerName}
                        onChange={(e) => {
                          setFormData({
                            ...formData,
                            partnerName: e.target.value,
                            partnerId: undefined,
                          });
                        }}
                        placeholder="اكتب اسم صاحب العمل (شريك)..."
                        className="w-full px-4 py-2 border-2 border-green-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 bg-green-50"
                      />
                      {formData.partnerName && (
                        <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                          <Building2 className="w-3 h-3" />
                          سيتم حفظ "{formData.partnerName}" كشريك عند حفظ الحجز
                        </p>
                      )}
                      {/* خيار الاختيار من قائمة الشركاء (اختياري) */}
                      <details className="mt-2">
                        <summary className="text-xs text-gray-600 cursor-pointer hover:text-green-600">
                          أو اختر من قائمة الشركاء الموجودين
                        </summary>
                        <div className="mt-2">
                          <select
                            value={formData.partnerId || ''}
                            onChange={(e) => {
                              const selectedPartner = partners?.find((p: any) => p?.partner?.id === Number(e.target.value));
                              setFormData({ 
                                ...formData, 
                                partnerId: e.target.value ? Number(e.target.value) : undefined,
                                partnerName: selectedPartner?.partner?.name || '',
                              });
                            }}
                            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                          >
                            <option value="">-- اختر من القائمة --</option>
                            {partners?.map((p: any) => (
                              p?.partner?.id ? (
                                <option key={p.partner.id} value={p.partner.id}>
                                  {p.partner.name}
                                </option>
                              ) : null
                            ))}
                          </select>
                        </div>
                      </details>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">مسؤول التنفيذ</label>
                  <div className="space-y-2">
                    {/* إدخال يدوي لمسؤول التنفيذ */}
                    <input
                      type="text"
                      value={formData.responsiblePersonName}
                      onChange={(e) => {
                        setFormData({
                          ...formData,
                          responsiblePersonName: e.target.value,
                          responsiblePersonId: undefined,
                        });
                      }}
                      placeholder="اكتب اسم مسؤول التنفيذ..."
                      className="w-full px-4 py-2 border-2 border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-purple-50"
                    />
                    {formData.responsiblePersonName && (
                      <p className="text-xs text-purple-600 mt-1 flex items-center gap-1">
                        <User className="w-3 h-3" />
                        سيتم حفظ "{formData.responsiblePersonName}" كمسؤول تنفيذ عند حفظ الحجز
                      </p>
                    )}
                    {/* خيار الاختيار من قائمة المستخدمين (اختياري) */}
                    <details className="mt-2">
                      <summary className="text-xs text-gray-600 cursor-pointer hover:text-purple-600">
                        أو اختر من قائمة المستخدمين
                      </summary>
                      <div className="mt-2">
                        <select
                          value={formData.responsiblePersonId || ''}
                          onChange={(e) => {
                            const selectedUser = usersData?.find((u: any) => u.id === Number(e.target.value));
                            setFormData({ 
                              ...formData, 
                              responsiblePersonId: e.target.value ? Number(e.target.value) : undefined,
                              responsiblePersonName: selectedUser?.name || '',
                            });
                          }}
                          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                        >
                          <option value="">-- اختر من القائمة --</option>
                          {usersData?.filter((u: any) => u.isActive).map((u: any) => (
                            <option key={u.id} value={u.id}>
                              {u.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </details>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* تبويب تفاصيل أطراف العملية - بناء كامل ومتكامل ومتوسع */}
          {showOperationPartiesTab && showOperationParties && (
            <div className="border-b pb-6 bg-gradient-to-r from-purple-50 via-blue-50 to-indigo-50 p-6 rounded-xl border-2 border-purple-300 shadow-lg">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold flex items-center gap-3 text-purple-800">
                  <Briefcase className="w-7 h-7" />
                  تفاصيل أطراف العملية
                </h3>
                <button
                  type="button"
                  onClick={() => setShowOperationPartiesTab(false)}
                  className="text-gray-500 hover:text-red-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                {/* معلومات صاحب العمل */}
                <div className="bg-white p-5 rounded-xl border-2 border-purple-200 shadow-md">
                  <h4 className="font-bold text-lg text-gray-800 mb-4 flex items-center gap-2 pb-3 border-b border-purple-200">
                    <Building2 className="w-6 h-6 text-purple-600" />
                    صاحب العمل
                  </h4>
                  {isB2B ? (
                    formData.companyId ? (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-gray-600">نوع الحجز:</span>
                          <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full font-bold text-sm">B2B (حجز شركات)</span>
                        </div>
                        <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                          <p className="text-sm text-gray-600 mb-1">الشركة المحددة:</p>
                          <p className="text-lg font-bold text-blue-900">{formData.companyName || 'غير محدد'}</p>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-green-600">
                          <Check className="w-4 h-4" />
                          <span>سيتم ربط الحجز بالشركة المحددة من قاعدة البيانات</span>
                        </div>
                      </div>
                    ) : formData.companyName ? (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-gray-600">نوع الحجز:</span>
                          <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full font-bold text-sm">B2B (شركة جديدة)</span>
                        </div>
                        <div className="p-3 bg-yellow-50 rounded-lg border-2 border-yellow-300">
                          <p className="text-sm text-gray-600 mb-1">اسم الشركة الجديدة:</p>
                          <p className="text-lg font-bold text-yellow-900">{formData.companyName}</p>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-yellow-600">
                          <AlertCircle className="w-4 h-4" />
                          <span>⚠️ سيتم إنشاء شركة جديدة تلقائياً عند حفظ الحجز</span>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 text-center">
                        <AlertCircle className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-500">لم يتم تحديد شركة</p>
                        <p className="text-xs text-gray-400 mt-1">يرجى اختيار شركة أو إدخال اسم شركة جديدة</p>
                      </div>
                    )
                  ) : formData.partnerId ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-600">نوع الحجز:</span>
                        <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full font-bold text-sm">عادي (لنا)</span>
                      </div>
                      <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                        <p className="text-sm text-gray-600 mb-1">الشريك المحدد:</p>
                        <p className="text-lg font-bold text-green-900">
                          {partners?.find((p: any) => p.partner?.id === formData.partnerId)?.partner?.name || 'غير محدد'}
                        </p>
                      </div>
                    </div>
                  ) : formData.partnerName ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-600">نوع الحجز:</span>
                        <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full font-bold text-sm">عادي (لنا)</span>
                      </div>
                      <div className="p-3 bg-green-50 rounded-lg border-2 border-green-300">
                        <p className="text-sm text-gray-600 mb-1">اسم الشريك (يدوي):</p>
                        <p className="text-lg font-bold text-green-900">{formData.partnerName}</p>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-green-600">
                        <AlertCircle className="w-4 h-4" />
                        <span>سيتم حفظ "{formData.partnerName}" كشريك عند حفظ الحجز</span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 text-center">
                      <AlertCircle className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm text-gray-500">لم يتم تحديد شريك</p>
                    </div>
                  )}
                </div>

                {/* معلومات مسؤول التنفيذ */}
                <div className="bg-white p-5 rounded-xl border-2 border-purple-200 shadow-md">
                  <h4 className="font-bold text-lg text-gray-800 mb-4 flex items-center gap-2 pb-3 border-b border-purple-200">
                    <User className="w-6 h-6 text-purple-600" />
                    مسؤول التنفيذ
                  </h4>
                  {formData.responsiblePersonId ? (
                    <div className="space-y-3">
                      <div className="p-3 bg-purple-50 rounded-lg border border-purple-200">
                        <p className="text-sm text-gray-600 mb-1">الاسم:</p>
                        <p className="text-lg font-bold text-purple-900">
                          {usersData?.find((u: any) => u.id === formData.responsiblePersonId)?.name || 'غير محدد'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-purple-600">
                        <Check className="w-4 h-4" />
                        <span>المسؤول عن تنفيذ ومتابعة الحجز</span>
                      </div>
                    </div>
                  ) : formData.responsiblePersonName ? (
                    <div className="space-y-3">
                      <div className="p-3 bg-purple-50 rounded-lg border-2 border-purple-300">
                        <p className="text-sm text-gray-600 mb-1">الاسم (يدوي):</p>
                        <p className="text-lg font-bold text-purple-900">{formData.responsiblePersonName}</p>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-purple-600">
                        <AlertCircle className="w-4 h-4" />
                        <span>سيتم حفظ "{formData.responsiblePersonName}" كمسؤول تنفيذ عند حفظ الحجز</span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 text-center">
                      <User className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm text-gray-500">لم يتم تحديد مسؤول تنفيذ</p>
                      <p className="text-xs text-gray-400 mt-1">اختياري - يمكن تحديده لاحقاً</p>
                    </div>
                  )}
                </div>
              </div>

              {/* ملخص شامل */}
              <div className="mt-6 p-5 bg-white rounded-xl border-2 border-purple-300 shadow-md">
                <h4 className="font-bold text-lg text-gray-800 mb-4 flex items-center gap-2 pb-3 border-b border-purple-200">
                  <Briefcase className="w-5 h-5 text-purple-600" />
                  ملخص شامل لأطراف العملية
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-3 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg border border-blue-200">
                    <p className="text-xs text-gray-600 mb-1">نوع الحجز</p>
                    <p className="font-bold text-lg">
                      {isB2B ? (
                        <span className="text-blue-600">حجز شركات (B2B)</span>
                      ) : (
                        <span className="text-green-600">حجز عادي</span>
                      )}
                    </p>
                  </div>
                  <div className="p-3 bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg border border-purple-200">
                    <p className="text-xs text-gray-600 mb-1">صاحب العمل</p>
                    <p className="font-bold text-lg text-purple-900">
                      {isB2B
                        ? (formData.companyName || 'غير محدد')
                        : (partners?.find((p: any) => p.partner?.id === formData.partnerId)?.partner?.name || 'غير محدد')}
                    </p>
                  </div>
                  <div className="p-3 bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg border border-indigo-200">
                    <p className="text-xs text-gray-600 mb-1">مسؤول التنفيذ</p>
                    <p className="font-bold text-lg text-indigo-900">
                      {formData.responsiblePersonId
                        ? (usersData?.find((u: any) => u.id === formData.responsiblePersonId)?.name || 'غير محدد')
                        : (formData.responsiblePersonName || 'غير محدد')}
                    </p>
                  </div>
                </div>
              </div>

              {/* معلومات إضافية */}
              <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-sm text-blue-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  <span>
                    {isB2B 
                      ? 'هذا الحجز سيتم ربطه بشركة (B2B) وسيظهر في صفحة حجوزات الشركات'
                      : 'هذا حجز عادي وسيتم ربطه بشريك محدد (إن وجد)'}
                  </span>
                </p>
              </div>
            </div>
          )}

          {/* المدفوعات والخصومات */}
          <div className="border-b pb-4">
            <h3 className="text-lg font-bold mb-4">المدفوعات والخصومات</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">خصم العميل</label>
                <input
                  type="number"
                  min="0"
                  value={formData.discountAmount}
                  onChange={(e) =>
                    setFormData({ ...formData, discountAmount: Number(e.target.value) })
                  }
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">المدفوع</label>
                <input
                  type="number"
                  min="0"
                  value={formData.paidAmount}
                  onChange={(e) =>
                    setFormData({ ...formData, paidAmount: Number(e.target.value) })
                  }
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">طريقة الدفع (الحساب) *</label>
                <select
                  value={formData.paymentMethodId || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, paymentMethodId: parseInt(e.target.value) })
                  }
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                  required
                >
                  <option value="">-- اختر الحساب --</option>
                  {paymentMethods && paymentMethods.length > 0 ? (
                    paymentMethods.map((method: any) => (
                      <option key={method.id} value={method.id}>
                        {method.name} ({method.type}) - رصيد: {method.currentBalance.toFixed(2)} ج
                      </option>
                    ))
                  ) : (
                    <option value="" disabled>لا توجد طرق دفع نشطة</option>
                  )}
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  اختر الحساب الذي سيتم إضافة المبلغ إليه
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">تحصيل الباص</label>
                <input
                  type="number"
                  min="0"
                  value={formData.busCollection}
                  onChange={(e) =>
                    setFormData({ ...formData, busCollection: Number(e.target.value) })
                  }
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">المصروفات</label>
                <input
                  type="number"
                  min="0"
                  value={formData.expensesTotal}
                  onChange={(e) =>
                    setFormData({ ...formData, expensesTotal: Number(e.target.value) })
                  }
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">الحالة</label>
                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({ ...formData, status: e.target.value as any })
                  }
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                >
                  <option value="pending">قيد الانتظار</option>
                  <option value="confirmed">مؤكد</option>
                  <option value="partially_paid">مدفوع جزئياً</option>
                  <option value="paid">مدفوع</option>
                  <option value="cancelled">ملغي</option>
                </select>
              </div>
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium mb-2">تفاصيل المصروفات</label>
              <textarea
                value={formData.expensesDetails}
                onChange={(e) =>
                  setFormData({ ...formData, expensesDetails: e.target.value })
                }
                rows={2}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          {/* الإجماليات */}
          <div className="bg-primary-50 p-4 rounded-lg">
            <h3 className="text-lg font-bold mb-4">الإجماليات</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-lg">
              <div>
                <span className="font-medium">الإجمالي: </span>
                <span className="font-bold text-primary-600">{totalPrice} جنيه</span>
              </div>
              <div>
                <span className="font-medium">المدفوع: </span>
                <span className="font-bold text-green-600">{formData.paidAmount} جنيه</span>
              </div>
              <div>
                <span className="font-medium">المتبقي: </span>
                <span className="font-bold text-red-600">{remainingAmount} جنيه</span>
              </div>
            </div>
            
            {/* تنبيه بوجود تحويلات معلقة */}
            {(pendingBookingTransfer || pendingSeatTransfer) && (
              <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm font-medium text-yellow-800 mb-1">
                  ⚠️ يوجد تحويلات معلقة للمحاسب:
                </p>
                <ul className="text-xs text-yellow-700 space-y-1">
                  {pendingBookingTransfer && (
                    <li>• حجز أساسي: {pendingBookingTransfer.amount} ج</li>
                  )}
                  {pendingSeatTransfer && (
                    <li>• حجز كرسي خاص (مقعد {pendingSeatTransfer.seatNumber}): {pendingSeatTransfer.amount} ج</li>
                  )}
                </ul>
                <p className="text-xs text-yellow-600 mt-2">
                  اضغط على زر "تحويل للمحاسب" لإرسالها
                </p>
              </div>
            )}
          </div>

          {/* ملاحظات */}
          <div>
            <label className="block text-sm font-medium mb-2">ملاحظات</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>

          {/* الأزرار */}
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
              {saveMutation.isPending ? 'جاري الحفظ...' : 'حفظ الحجز'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};

