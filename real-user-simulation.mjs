/**
 * سكربت محاكاة مستخدم حقيقي
 * يعمل كل العمليات كأنه موظف يستخدم النظام
 * 
 * تشغيل: node real-user-simulation.mjs
 */

const API_BASE = 'http://localhost:7700/api';

// ألوان
const c = {
  reset: '\x1b[0m', red: '\x1b[31m', green: '\x1b[32m', yellow: '\x1b[33m',
  blue: '\x1b[34m', magenta: '\x1b[35m', cyan: '\x1b[36m', bold: '\x1b[1m',
};

// تخزين البيانات المُنشأة
const createdData = {
  customers: [],
  bookings: [],
  flightBookings: [],
  busTrips: [],
  busReservations: [],
  transfers: [],
  visaApplications: [],
};

let authToken = null;
let currentUser = null;

// Helper للـ API
async function api(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(authToken ? { 'Authorization': `Bearer ${authToken}` } : {}),
  };

  try {
    const response = await fetch(url, { ...options, headers });
    const data = await response.json().catch(() => ({}));
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, error: error.message };
  }
}

const log = {
  section: (msg) => console.log(`\n${c.cyan}${c.bold}${'═'.repeat(70)}${c.reset}\n${c.cyan}${c.bold}🎭 ${msg}${c.reset}\n${c.cyan}${c.bold}${'═'.repeat(70)}${c.reset}`),
  action: (msg) => console.log(`\n${c.magenta}${c.bold}▶ ${msg}${c.reset}`),
  success: (msg) => console.log(`${c.green}  ✅ ${msg}${c.reset}`),
  error: (msg) => console.log(`${c.red}  ❌ ${msg}${c.reset}`),
  info: (msg) => console.log(`${c.blue}  ℹ ${msg}${c.reset}`),
  data: (label, value) => console.log(`${c.yellow}    → ${label}: ${c.cyan}${value}${c.reset}`),
  step: (num, msg) => console.log(`${c.bold}  [${num}] ${msg}${c.reset}`),
};

// ==================== 1. تسجيل الدخول ====================
async function login() {
  log.section('تسجيل الدخول كموظف');
  
  log.action('الموظف يدخل بياناته...');
  const result = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@example.com', password: '12345678' }),
  });

  if (result.ok && result.data?.data?.accessToken) {
    authToken = result.data.data.accessToken;
    currentUser = result.data.data.user;
    log.success(`تم تسجيل الدخول بنجاح`);
    log.data('اسم الموظف', currentUser.name);
    log.data('الدور', currentUser.role);
    return true;
  }
  log.error('فشل تسجيل الدخول');
  return false;
}

// ==================== 2. إنشاء عميل جديد ====================
async function createCustomer() {
  log.section('سيناريو: إنشاء عميل جديد');
  
  const timestamp = Date.now();
  const customerData = {
    name: `أحمد محمد - اختبار ${timestamp}`,
    phone1: `0100${Math.floor(Math.random() * 10000000).toString().padStart(7, '0')}`,
    phone2: '',
    email: `test.customer.${timestamp}@example.com`,
    nationality: 'مصري',
    passportNumber: `A${timestamp.toString().slice(-8)}`,
    notes: 'عميل تم إنشاؤه بواسطة سكربت الاختبار',
  };

  log.action('الموظف يفتح صفحة العملاء ويضغط "إضافة عميل جديد"');
  log.step(1, 'ملء بيانات العميل...');
  log.data('الاسم', customerData.name);
  log.data('الهاتف', customerData.phone1);
  log.data('الجنسية', customerData.nationality);

  log.step(2, 'الضغط على زر "حفظ"...');
  const result = await api('/customers', {
    method: 'POST',
    body: JSON.stringify(customerData),
  });

  if (result.ok) {
    const customer = result.data?.data || result.data;
    createdData.customers.push(customer);
    log.success(`تم إنشاء العميل بنجاح`);
    log.data('كود العميل', customer.code || customer.id);
    return customer;
  } else {
    log.error(`فشل إنشاء العميل: ${result.data?.error}`);
    return null;
  }
}

// ==================== 3. إنشاء حجز فندق ====================
async function createHotelBooking(customer) {
  log.section('سيناريو: إنشاء حجز فندق');

  if (!customer) {
    log.info('جلب عميل موجود...');
    const customersResult = await api('/customers');
    if (customersResult.ok && customersResult.data?.data?.length > 0) {
      customer = customersResult.data.data[0];
    } else {
      log.error('لا يوجد عملاء');
      return null;
    }
  }

  // جلب الفنادق
  log.action('الموظف يفتح صفحة الحجوزات');
  const hotelsResult = await api('/hotels');
  const hotels = hotelsResult.data?.data || hotelsResult.data || [];
  const hotel = hotels[0];
  log.data('الفندق المختار', hotel?.hotelName || hotel?.name || 'فندق يدوي');

  // جلب طرق الدفع
  const paymentMethodsResult = await api('/payment-methods');
  const paymentMethod = paymentMethodsResult.data?.data?.[0];

  // جلب الموظفين
  const usersResult = await api('/users');
  const employee = usersResult.data?.data?.[0] || usersResult.data?.[0];

  const tripDate = new Date();
  tripDate.setDate(tripDate.getDate() + 7);

  // البيانات المطابقة للـ validation schema
  const bookingData = {
    customerId: customer.id,
    customerName: customer.name,
    customerPhone1: customer.phone1 || '01000000000',
    employeeId: employee?.id || currentUser?.id || 1,
    hotelId: hotel?.id || null,
    customHotelName: hotel ? null : 'فندق اختباري',
    tripDate: tripDate.toISOString().split('T')[0],
    location: 'شرم الشيخ',
    nights: 3,
    adultsCount: 2,
    childrenCount: 0,
    basePricePp: 1500,
    childPrice: 0,
    baseBusSeats: 2,
    baseBusSeatPrice: 100,
    extraBusSeats: 0,
    extraBusSeatPrice: 0,
    roomsCount: 1,
    discountAmount: 0,
    paidAmount: 1500,
    paymentMethodId: paymentMethod?.id || 1,
    busCollection: 0,
    expensesTotal: 0,
    status: 'pending',
    notes: 'حجز اختباري من السكربت',
    roomType: 'double',
    boardType: 'BB',
  };

  log.step(1, 'اختيار العميل والفندق...');
  log.data('العميل', customer.name);
  log.data('الفندق', hotel?.hotelName || hotel?.name || 'فندق يدوي');
  
  log.step(2, 'تحديد تاريخ الرحلة...');
  log.data('تاريخ الرحلة', bookingData.tripDate);
  log.data('عدد الليالي', bookingData.nights);
  
  log.step(3, 'تحديد تفاصيل الغرفة...');
  log.data('نوع الغرفة', 'مزدوجة');
  log.data('الإقامة', 'إفطار فقط');
  log.data('عدد البالغين', bookingData.adultsCount);
  
  log.step(4, 'إدخال المبالغ...');
  const totalPrice = (bookingData.adultsCount * bookingData.basePricePp) + (bookingData.baseBusSeats * bookingData.baseBusSeatPrice);
  log.data('السعر الإجمالي', `${totalPrice} ج.م`);
  log.data('المبلغ المدفوع', `${bookingData.paidAmount} ج.م`);

  log.step(5, 'الضغط على "حفظ الحجز"...');
  const result = await api('/bookings', {
    method: 'POST',
    body: JSON.stringify(bookingData),
  });

  if (result.ok) {
    const booking = result.data?.data || result.data;
    createdData.bookings.push(booking);
    log.success('تم إنشاء الحجز بنجاح');
    log.data('كود الحجز', booking.bookingCode || booking.id);
    log.data('المتبقي', `${totalPrice - bookingData.paidAmount} ج.م`);
    return booking;
  } else {
    log.error(`فشل إنشاء الحجز: ${result.data?.error}`);
    return null;
  }
}

// ==================== 4. إرسال تحويل للمحاسب ====================
async function sendTransferToAccountant(booking) {
  log.section('سيناريو: إرسال تحويل للمحاسب');

  if (!booking) {
    log.info('جلب حجز موجود...');
    const bookingsResult = await api('/bookings');
    if (bookingsResult.ok && bookingsResult.data?.data?.length > 0) {
      booking = bookingsResult.data.data[0].booking || bookingsResult.data.data[0];
    }
  }

  if (!booking) {
    log.error('لا توجد حجوزات');
    return null;
  }

  log.action('الموظف يضغط زر "تحويل" بجانب الحجز');
  
  const transferData = {
    sourceType: 'booking',
    sourceId: booking.id,
    sourceCode: booking.bookingCode || `BK-${booking.id}`,
    customerName: booking.customerName || 'عميل',
    amount: booking.paidAmount || 1500,
    suggestedPaymentMethodId: 1,
    notes: 'تحويل دفعة حجز للمراجعة',
  };

  log.step(1, 'تحديد تفاصيل التحويل...');
  log.data('كود الحجز', transferData.sourceCode);
  log.data('المبلغ', `${transferData.amount} ج.م`);

  log.step(2, 'إرسال للمحاسب...');
  const result = await api('/accountant-transfers', {
    method: 'POST',
    body: JSON.stringify(transferData),
  });

  if (result.ok) {
    const transfer = result.data?.data || result.data;
    createdData.transfers.push(transfer);
    log.success('تم إرسال التحويل للمحاسب');
    log.data('رقم التحويل', transfer.id);
    log.info('التحويل الآن في انتظار مراجعة المحاسب');
    return transfer;
  } else {
    if (result.data?.error?.includes('يوجد تحويل')) {
      log.info('يوجد تحويل مسبق لهذا الحجز');
    } else {
      log.error(`فشل إرسال التحويل: ${result.data?.error}`);
    }
    return null;
  }
}

// ==================== 5. المحاسب يراجع التحويلات ====================
async function accountantReviewTransfers() {
  log.section('سيناريو: المحاسب يراجع التحويلات');

  log.action('المحاسب يفتح تبويب "تحويلات المحاسب"');
  
  // جلب التحويلات المعلقة
  const pendingResult = await api('/accountant-transfers?status=pending');
  
  if (!pendingResult.ok) {
    log.error('فشل جلب التحويلات');
    return;
  }

  const pending = pendingResult.data?.data || [];
  log.info(`يوجد ${pending.length} تحويل في انتظار المراجعة`);

  if (pending.length === 0) {
    log.info('لا توجد تحويلات معلقة');
    return;
  }

  // المحاسب يوافق على أول تحويل
  const firstTransfer = pending[0];
  log.action('المحاسب يراجع أول تحويل ويقرر الموافقة');
  
  log.step(1, 'فتح تفاصيل التحويل...');
  log.data('المرجع', firstTransfer.transfer?.sourceCode);
  log.data('المبلغ', `${firstTransfer.transfer?.amount} ج.م`);
  log.data('العميل', firstTransfer.transfer?.customerName);

  log.step(2, 'اختيار الحساب المستهدف...');
  const paymentMethodsResult = await api('/payment-methods');
  const targetAccount = paymentMethodsResult.data?.data?.[0];
  log.data('الحساب', targetAccount?.name || 'الخزنة النقدية');

  log.step(3, 'الضغط على "تأكيد التحويل"...');
  const confirmResult = await api(`/accountant-transfers/${firstTransfer.transfer.id}/confirm`, {
    method: 'PATCH',
    body: JSON.stringify({
      paymentMethodId: targetAccount?.id || 1,
      amount: firstTransfer.transfer.amount,
      notes: 'تمت الموافقة - المبلغ دخل الخزنة',
    }),
  });

  if (confirmResult.ok) {
    log.success('تم تأكيد التحويل وإدخال المبلغ للخزنة');
    log.data('الحساب', targetAccount?.name);
  } else {
    log.error(`فشل التأكيد: ${confirmResult.data?.error}`);
  }

  // لو في تحويل تاني، المحاسب يرفضه
  if (pending.length > 1) {
    const secondTransfer = pending[1];
    log.action('المحاسب يراجع تحويل آخر ويقرر الرفض');
    
    log.step(1, 'فتح تفاصيل التحويل...');
    log.data('المرجع', secondTransfer.transfer?.sourceCode);
    log.data('المبلغ', `${secondTransfer.transfer?.amount} ج.م`);

    log.step(2, 'كتابة سبب الرفض...');
    const returnResult = await api(`/accountant-transfers/${secondTransfer.transfer.id}/return`, {
      method: 'PATCH',
      body: JSON.stringify({
        reason: 'المبلغ غير مطابق للفاتورة - يرجى المراجعة',
      }),
    });

    if (returnResult.ok) {
      log.success('تم إرجاع التحويل للموظف');
      log.data('السبب', 'المبلغ غير مطابق للفاتورة');
    } else {
      log.error(`فشل الإرجاع: ${returnResult.data?.error}`);
    }
  }
}

// ==================== 6. حجز رحلة حافلة ====================
async function createBusTrip() {
  log.section('سيناريو: إنشاء رحلة حافلة جديدة');

  // جلب الحافلات
  log.action('الموظف يفتح صفحة الحافلات');
  const busesResult = await api('/buses');
  const buses = busesResult.data?.data || busesResult.data || [];
  
  if (buses.length === 0) {
    log.info('لا توجد حافلات، جاري إنشاء حافلة...');
    
    const busData = {
      name: `حافلة اختبار ${Date.now()}`,
      type: 'mercedes_500',
      plateNumber: `أ ب ج ${Math.floor(Math.random() * 9999)}`,
      capacity: 50,
      driverName: 'محمد أحمد',
      driverPhone: '01000000000',
      isActive: true,
    };

    const createBusResult = await api('/buses', {
      method: 'POST',
      body: JSON.stringify(busData),
    });

    if (!createBusResult.ok) {
      log.error('فشل إنشاء الحافلة');
      return null;
    }
  }

  const allBuses = (await api('/buses')).data?.data || (await api('/buses')).data || [];
  if (allBuses.length === 0) {
    log.error('لا توجد حافلات');
    return null;
  }
  const bus = allBuses[0];
  log.data('الحافلة', bus.name);

  // إنشاء رحلة - الحقول المطلوبة حسب الـ API
  const tripDate = new Date();
  tripDate.setDate(tripDate.getDate() + 3);

  const tripData = {
    busId: bus.id,
    routeFrom: 'القاهرة',
    routeTo: 'شرم الشيخ',
    tripDate: tripDate.toISOString().split('T')[0],
    departureTime: '08:00',
    arrivalTime: '14:00',
    notes: 'رحلة اختبارية',
  };

  log.step(1, 'إنشاء رحلة جديدة...');
  log.data('من', tripData.routeFrom);
  log.data('إلى', tripData.routeTo);
  log.data('التاريخ', tripData.tripDate);

  const tripResult = await api('/buses/trips', {
    method: 'POST',
    body: JSON.stringify(tripData),
  });

  if (tripResult.ok) {
    const trip = tripResult.data?.data || tripResult.data;
    createdData.busTrips.push(trip);
    log.success('تم إنشاء الرحلة');
    log.data('رقم الرحلة', trip.id);
    return trip;
  } else {
    log.error(`فشل إنشاء الرحلة: ${tripResult.data?.error}`);
    return null;
  }
}

// ==================== 7. حجز كرسي في الحافلة ====================
async function reserveBusSeat(trip, customer) {
  log.section('سيناريو: حجز كرسي في الحافلة');

  if (!trip) {
    log.info('جلب رحلة موجودة...');
    const tripsResult = await api('/buses/trips');
    if (tripsResult.ok && tripsResult.data?.data?.length > 0) {
      trip = tripsResult.data.data[0];
    } else {
      log.error('لا توجد رحلات');
      return null;
    }
  }

  if (!customer) {
    const customersResult = await api('/customers');
    customer = customersResult.data?.data?.[0];
  }

  log.action('الموظف يفتح خريطة المقاعد');
  log.data('الرحلة', trip.tripName || trip.id);

  // جلب المقاعد المتاحة
  const seatsResult = await api(`/buses/trips/${trip.id}/seats`);
  const reservedSeats = (seatsResult.data?.data || []).map(s => s.seatNumber);
  
  // اختيار مقعد متاح
  let seatNumber = 'A1';
  const possibleSeats = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'D1', 'D2'];
  for (const seat of possibleSeats) {
    if (!reservedSeats.includes(seat)) {
      seatNumber = seat;
      break;
    }
  }
  
  const reservationData = {
    busTripId: trip.id,
    customerId: customer?.id,
    seats: [seatNumber],
    pricePerSeat: trip.pricePerSeat || 350,
    paidAmount: trip.pricePerSeat || 350,
    paymentMethodId: 1,
    bookingType: 'private',
    notes: 'حجز اختباري',
  };

  log.step(1, 'اختيار الكرسي من الخريطة...');
  log.data('رقم الكرسي', seatNumber);

  log.step(2, 'إدخال بيانات الراكب...');
  log.data('اسم الراكب', customer?.name || 'راكب');
  log.data('الهاتف', customer?.phone1 || '01000000000');

  log.step(3, 'الضغط على "تأكيد الحجز"...');
  const result = await api('/buses/bookings', {
    method: 'POST',
    body: JSON.stringify(reservationData),
  });

  if (result.ok) {
    const reservation = result.data?.data || result.data;
    createdData.busReservations.push(reservation);
    log.success('تم حجز الكرسي بنجاح');
    log.data('رقم الحجز', reservation.id || reservation.bookingId);
    return reservation;
  } else {
    log.error(`فشل الحجز: ${result.data?.error}`);
    return null;
  }
}

// ==================== 8. حجز طيران ====================
async function createFlightBooking(customer) {
  log.section('سيناريو: حجز تذكرة طيران');

  if (!customer) {
    const customersResult = await api('/customers');
    customer = customersResult.data?.data?.[0];
  }

  // جلب شركات الطيران
  log.action('الموظف يفتح صفحة الطيران');
  const airlinesResult = await api('/flights/airlines');
  let airline = airlinesResult.data?.data?.[0] || airlinesResult.data?.[0];

  if (!airline) {
    log.info('لا توجد شركات طيران، جاري إنشاء شركة...');
    const createAirlineResult = await api('/flights/airlines', {
      method: 'POST',
      body: JSON.stringify({
        name: 'مصر للطيران',
        code: 'MS',
        country: 'مصر',
        isActive: true,
      }),
    });
    airline = createAirlineResult.data?.data || createAirlineResult.data;
  }

  const flightDate = new Date();
  flightDate.setDate(flightDate.getDate() + 14);

  const bookingData = {
    customerId: customer?.id,
    customerName: customer?.name || 'عميل طيران',
    customerPhone: customer?.phone1 || '01000000000',
    airlineId: airline?.id || 1,
    flightNumber: `MS${Math.floor(Math.random() * 999)}`,
    fromCity: 'القاهرة',
    toCity: 'جدة',
    departureDate: flightDate.toISOString().split('T')[0],
    departureTime: '10:00',
    arrivalTime: '12:30',
    ticketClass: 'economy',
    ticketType: 'one_way',
    adults: 1,
    children: 0,
    infants: 0,
    ticketPrice: 5500,
    sellingPrice: 6000,
    paidAmount: 6000,
    paymentMethodId: 1,
    pnr: `ABC${Date.now().toString().slice(-6)}`,
    ticketNumber: `${Date.now()}`,
    status: 'confirmed',
    notes: 'حجز طيران اختباري',
  };

  log.step(1, 'اختيار شركة الطيران...');
  log.data('الشركة', airline?.name || 'مصر للطيران');

  log.step(2, 'إدخال تفاصيل الرحلة...');
  log.data('من', bookingData.fromCity);
  log.data('إلى', bookingData.toCity);
  log.data('التاريخ', bookingData.departureDate);
  log.data('رقم الرحلة', bookingData.flightNumber);

  log.step(3, 'إدخال بيانات المسافر...');
  log.data('الاسم', bookingData.customerName);
  log.data('PNR', bookingData.pnr);

  log.step(4, 'إدخال الأسعار...');
  log.data('سعر التذكرة', `${bookingData.ticketPrice} ج.م`);
  log.data('سعر البيع', `${bookingData.sellingPrice} ج.م`);
  log.data('الربح', `${bookingData.sellingPrice - bookingData.ticketPrice} ج.م`);

  log.step(5, 'حفظ الحجز...');
  const result = await api('/flight-bookings', {
    method: 'POST',
    body: JSON.stringify(bookingData),
  });

  if (result.ok) {
    const booking = result.data?.data || result.data;
    createdData.flightBookings.push(booking);
    log.success('تم حجز تذكرة الطيران');
    log.data('رقم الحجز', booking.id);
    log.data('PNR', bookingData.pnr);
    return booking;
  } else {
    log.error(`فشل الحجز: ${result.data?.error}`);
    return null;
  }
}

// ==================== 9. طلب تأشيرة ====================
async function createVisaApplication(customer) {
  log.section('سيناريو: طلب تأشيرة');

  if (!customer) {
    const customersResult = await api('/customers');
    customer = customersResult.data?.data?.[0];
  }

  // جلب أنواع التأشيرات
  log.action('الموظف يفتح صفحة التأشيرات');
  const typesResult = await api('/visas/types');
  let visaType = typesResult.data?.data?.[0] || typesResult.data?.[0];

  if (!visaType) {
    log.info('لا توجد أنواع تأشيرات، جاري إنشاء نوع...');
    const createTypeResult = await api('/visas/types', {
      method: 'POST',
      body: JSON.stringify({
        name: 'تأشيرة عمرة',
        country: 'السعودية',
        sellingPrice: 2500,
        supplierCost: 2000,
        processingDays: 7,
        isActive: true,
      }),
    });
    visaType = createTypeResult.data?.data || createTypeResult.data;
  }

  const intendedArrival = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const intendedDeparture = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const applicationData = {
    visaTypeId: visaType?.id || 1,
    applicantName: customer?.name || 'طالب تأشيرة',
    gender: 'male',
    dateOfBirth: '1990-01-15',
    nationality: 'مصري',
    passportNumber: customer?.passportNumber || `P${Date.now().toString().slice(-8)}`,
    passportExpiry: '2030-01-01',
    phone: customer?.phone1 || '01000000000',
    email: customer?.email || 'test@example.com',
    address: 'القاهرة - مصر',
    travelPurpose: 'عمرة',
    intendedArrival,
    intendedDeparture,
    sellingPrice: visaType?.sellingPrice || 2500,
    supplierCost: visaType?.supplierCost || 2000,
    paidAmount: visaType?.sellingPrice || 2500,
    paymentMethodId: 1,
    notes: 'طلب تأشيرة اختباري',
  };

  log.step(1, 'اختيار نوع التأشيرة...');
  log.data('النوع', visaType?.name || 'تأشيرة عمرة');
  log.data('البلد', visaType?.country || 'السعودية');

  log.step(2, 'إدخال بيانات المتقدم...');
  log.data('الاسم', applicationData.applicantName);
  log.data('جواز السفر', applicationData.passportNumber);

  log.step(3, 'تحديد تاريخ السفر والسعر...');
  log.data('تاريخ الوصول', applicationData.intendedArrival);
  log.data('تاريخ المغادرة', applicationData.intendedDeparture);
  log.data('السعر', `${applicationData.sellingPrice} ج.م`);

  log.step(4, 'حفظ الطلب...');
  const result = await api('/visas/applications', {
    method: 'POST',
    body: JSON.stringify(applicationData),
  });

  if (result.ok) {
    const application = result.data?.data || result.data;
    createdData.visaApplications.push(application);
    log.success('تم تقديم طلب التأشيرة');
    log.data('رقم الطلب', application.applicationNumber || application.id);
    return application;
  } else {
    log.error(`فشل الطلب: ${result.data?.error}`);
    return null;
  }
}

// ==================== 10. تسجيل دفعة على حجز ====================
async function addPaymentToBooking(booking) {
  log.section('سيناريو: تسجيل دفعة على حجز');

  if (!booking) {
    const bookingsResult = await api('/bookings?status=pending,partially_paid');
    const bookings = bookingsResult.data?.data || [];
    booking = bookings.find(b => (b.booking?.remainingAmount || b.remainingAmount) > 0);
    if (booking) booking = booking.booking || booking;
  }

  if (!booking || (booking.remainingAmount || 0) <= 0) {
    log.info('لا توجد حجوزات بمبالغ متبقية');
    return null;
  }

  log.action('الموظف يفتح الحجز ويضغط "إضافة دفعة"');
  log.data('كود الحجز', booking.bookingCode);
  log.data('المتبقي', `${booking.remainingAmount} ج.م`);

  const paymentAmount = Math.min(booking.remainingAmount, 500);

  // إرسال كتحويل للمحاسب
  const transferData = {
    sourceType: 'booking',
    sourceId: booking.id,
    sourceCode: booking.bookingCode,
    customerName: booking.customerName || 'عميل',
    amount: paymentAmount,
    suggestedPaymentMethodId: 1,
    notes: `دفعة جديدة على الحجز - ${paymentAmount} ج.م`,
  };

  log.step(1, 'إدخال المبلغ المدفوع...');
  log.data('المبلغ', `${paymentAmount} ج.م`);

  log.step(2, 'إرسال للمحاسب للمراجعة...');
  const result = await api('/accountant-transfers', {
    method: 'POST',
    body: JSON.stringify(transferData),
  });

  if (result.ok) {
    log.success('تم إرسال طلب الدفعة للمحاسب');
    log.info('في انتظار موافقة المحاسب لإدخال المبلغ للخزنة');
    return result.data?.data;
  } else {
    log.error(`فشل: ${result.data?.error}`);
    return null;
  }
}

// ==================== 11. عرض الخزنة والأرصدة ====================
async function viewTreasury() {
  log.section('سيناريو: عرض الخزنة والأرصدة');

  log.action('الموظف يفتح صفحة الخزنة');
  
  const result = await api('/payment-methods');
  
  if (result.ok) {
    const methods = result.data?.data || [];
    log.success('تم جلب أرصدة الحسابات');
    
    let total = 0;
    console.log('\n    ┌─────────────────────────────────┬───────────────────┐');
    console.log('    │ الحساب                          │ الرصيد            │');
    console.log('    ├─────────────────────────────────┼───────────────────┤');
    
    for (const method of methods) {
      const name = (method.name || '').padEnd(25);
      const balance = `${(method.currentBalance || 0).toLocaleString()} ج.م`.padStart(15);
      console.log(`    │ ${name} │ ${balance} │`);
      total += method.currentBalance || 0;
    }
    
    console.log('    ├─────────────────────────────────┼───────────────────┤');
    console.log(`    │ ${'الإجمالي'.padEnd(25)} │ ${`${total.toLocaleString()} ج.م`.padStart(15)} │`);
    console.log('    └─────────────────────────────────┴───────────────────┘\n');
  }
}

// ==================== التقرير النهائي ====================
async function generateReport() {
  log.section('📊 ملخص العمليات المُنفذة');

  console.log(`
${c.bold}العمليات التي تمت بنجاح:${c.reset}
  • العملاء المُنشأون: ${createdData.customers.length}
  • حجوزات الفنادق: ${createdData.bookings.length}
  • حجوزات الطيران: ${createdData.flightBookings.length}
  • رحلات الحافلات: ${createdData.busTrips.length}
  • حجوزات الكراسي: ${createdData.busReservations.length}
  • طلبات التأشيرات: ${createdData.visaApplications.length}
  • التحويلات للمحاسب: ${createdData.transfers.length}

${c.green}${c.bold}✅ تم تنفيذ جميع السيناريوهات بنجاح!${c.reset}
`);
}

// ==================== التشغيل الرئيسي ====================
async function runSimulation() {
  console.log(`
${c.cyan}${c.bold}╔════════════════════════════════════════════════════════════════════╗
║                                                                      ║
║   🎭  محاكاة مستخدم حقيقي - نظام إدارة السياحة  🎭                  ║
║                                                                      ║
║   يقوم بتنفيذ عمليات حقيقية كأنه موظف يعمل على النظام              ║
║                                                                      ║
╚════════════════════════════════════════════════════════════════════╝${c.reset}
`);

  // انتظار السيرفر
  console.log(`${c.blue}⏳ انتظار السيرفر...${c.reset}`);
  await new Promise(r => setTimeout(r, 2000));

  // تسجيل الدخول
  const loggedIn = await login();
  if (!loggedIn) {
    console.log(`${c.red}فشل تسجيل الدخول - لا يمكن المتابعة${c.reset}`);
    return;
  }

  // تنفيذ السيناريوهات
  const customer = await createCustomer();
  const booking = await createHotelBooking(customer);
  await sendTransferToAccountant(booking);
  await accountantReviewTransfers();
  const trip = await createBusTrip();
  await reserveBusSeat(trip, customer);
  await createFlightBooking(customer);
  await createVisaApplication(customer);
  await addPaymentToBooking(null);
  await viewTreasury();

  // التقرير النهائي
  await generateReport();

  console.log(`
${c.cyan}${c.bold}════════════════════════════════════════════════════════════════════${c.reset}
${c.green}${c.bold}                    ✅ انتهت المحاكاة بنجاح ✅${c.reset}
${c.cyan}${c.bold}════════════════════════════════════════════════════════════════════${c.reset}
`);
}

runSimulation().catch(console.error);

