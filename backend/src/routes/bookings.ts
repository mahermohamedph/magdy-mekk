import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { bookings, customers, users, hotels, packages as packagesSchema, busTrips, partners, bookingRooms } from '../db/schema/index.js';
import { eq, and, gte, lte, like, desc, sql, inArray } from 'drizzle-orm';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';
import { createBookingSchema, updateBookingSchema } from '../validations/booking.js';
import { generateBookingCode, generateCustomerCode } from '../utils/code-generator.js';
import { calculateBookingTotal } from '../utils/calculations.js';
import {
  calculateBookingStatus,
} from '../services/booking-financial.js';
import { createReceipt, getReceiptNumber } from '../utils/receipt-generator.js';

const router = Router();

// Get all bookings with filters
router.get('/', authenticate, authorize('bookings', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      page = '1',
      pageSize = '20',
      search = '',
      status = '',
      fromDate = '',
      toDate = '',
    } = req.query;

    const pageNum = parseInt(page as string);
    const pageSizeNum = parseInt(pageSize as string);
    const offset = (pageNum - 1) * pageSizeNum;

    let query = db.select({
      booking: bookings,
      customer: customers,
      employee: {
        id: users.id,
        name: users.name,
        code: users.code,
      },
      hotel: hotels,
    })
      .from(bookings)
      .leftJoin(customers, eq(bookings.customerId, customers.id))
      .leftJoin(users, eq(bookings.employeeId, users.id))
      .leftJoin(hotels, eq(bookings.hotelId, hotels.id));

    const conditions = [];

    if (search) {
      conditions.push(
        sql`${bookings.bookingCode} LIKE ${`%${search}%`} OR ${customers.name} LIKE ${`%${search}%`}`
      );
    }

    if (status) {
      // Support multiple statuses separated by comma
      const statuses = (status as string).split(',').map(s => s.trim());
      if (statuses.length === 1) {
        conditions.push(eq(bookings.status, statuses[0] as any));
      } else {
        // Multiple statuses: use OR condition
        conditions.push(
          sql`${bookings.status} IN (${sql.join(statuses.map(s => sql`${s}`), sql`, `)})`
        );
      }
    }

    if (fromDate) {
      conditions.push(gte(bookings.tripDate, fromDate as string));
    }

    if (toDate) {
      conditions.push(lte(bookings.tripDate, toDate as string));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    const results = await query
      .orderBy(desc(bookings.createdAt))
      .limit(pageSizeNum)
      .offset(offset)
      .all();

    const countResult = await db.select({ count: sql<number>`count(*)` })
      .from(bookings)
      .get();

    res.json({
      success: true,
      data: results,
      pagination: {
        page: pageNum,
        pageSize: pageSizeNum,
        total: countResult?.count || 0,
        totalPages: Math.ceil((countResult?.count || 0) / pageSizeNum),
      },
    });
  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({ error: 'Failed to get bookings' });
  }
});

// Get upcoming trips - مع معلومات النقل الكاملة
router.get('/upcoming', authenticate, authorize('bookings', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { date = '' } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];

    // 1. جلب الحجوزات مع البيانات الأساسية
    const results = await db.select({
      booking: bookings,
      customer: customers,
      hotel: hotels,
      busTrip: busTrips,
      partner: partners,
      employee: {
        id: users.id,
        name: users.name,
        code: users.code,
      },
      customHotelName: bookings.customHotelName,
    })
      .from(bookings)
      .leftJoin(customers, eq(bookings.customerId, customers.id))
      .leftJoin(hotels, eq(bookings.hotelId, hotels.id))
      .leftJoin(busTrips, eq(bookings.busTripId, busTrips.id))
      .leftJoin(partners, eq(bookings.partnerId, partners.id))
      .leftJoin(users, eq(bookings.employeeId, users.id))
      .where(
        and(
          eq(bookings.tripDate, targetDate as string),
          sql`${bookings.status} != 'cancelled'`
        )
      )
      .orderBy(bookings.tripDate)
      .all();

    // 2. إضافة معلومات النقل لكل حجز - جلب جميع المقاعد
    const { busSeatReservations } = await import('../db/schema/bus-seats.js');

    // Dynamic imports for B2B (may not exist in all setups)
    let b2bTransportBookings: any = null;
    let companies: any = null;
    try {
      const b2bModule = await import('../db/schema/b2b-bookings.js');
      b2bTransportBookings = b2bModule.b2bTransportBookings;
    } catch (e) {
      console.warn('⚠️ B2B bookings schema not available:', (e as Error).message);
    }

    try {
      const companiesModule = await import('../db/schema/companies.js');
      companies = companiesModule.companies;
    } catch (e) {
      console.warn('⚠️ Companies schema not available:', (e as Error).message);
    }

    // 2.5. جلب المقاعد التي لها partnerId (شركات خارجية) ولكن بدون bookingId
    // هذه المقاعد قد تكون مرتبطة بحجوزات عبر partnerId فقط
    const seatsWithPartnerOnly = await db.select({
      seatNumber: busSeatReservations.seatNumber,
      bookingSystem: busSeatReservations.bookingSystem,
      busTripId: busSeatReservations.busTripId,
      partnerId: busSeatReservations.partnerId,
      bookingType: busSeatReservations.bookingType,
      customerId: busSeatReservations.customerId,
      customerName: customers.name,
    })
      .from(busSeatReservations)
      .leftJoin(customers, eq(busSeatReservations.customerId, customers.id))
      .leftJoin(busTrips, eq(busSeatReservations.busTripId, busTrips.id))
      .where(and(
        eq(busTrips.tripDate, targetDate as string),
        eq(busSeatReservations.status, 'confirmed'),
        sql`(${busSeatReservations.bookingId} IS NULL OR ${busSeatReservations.bookingId} = 0)`,
        sql`${busSeatReservations.partnerId} IS NOT NULL`
      ))
      .all();

    // تجميع المقاعد حسب partnerId و busTripId
    const partnerSeatsMap = new Map<string, Array<{ seatNumber: string; bookingSystem: string; passengerName?: string }>>();
    seatsWithPartnerOnly.forEach(seat => {
      const key = `${seat.partnerId}-${seat.busTripId}`;
      if (!partnerSeatsMap.has(key)) {
        partnerSeatsMap.set(key, []);
      }
      partnerSeatsMap.get(key)!.push({
        seatNumber: seat.seatNumber,
        bookingSystem: seat.bookingSystem || 'old',
        passengerName: seat.customerName || undefined,
      });
    });

    const resultsWithTransport = await Promise.all(
      results.map(async (item) => {
        let transportSeats: Array<{ seatNumber: string; bookingSystem: string; passengerName?: string }> = [];
        let bookingSystem: string | null = null;
        let busTrip = item.busTrip;

        // البحث عن حجز المقاعد بطريقتين:
        // 1. عبر bookingId في جدول الحجوزات (جلب جميع المقاعد)
        // 2. عبر customerId + تاريخ الرحلة (جلب جميع المقاعد)

        // طريقة 1: البحث بـ bookingId - جلب جميع المقاعد مع أسماء المسافرين
        if (item.booking.id) {
          const seatsByBooking = await db.select({
            seatNumber: busSeatReservations.seatNumber,
            bookingSystem: busSeatReservations.bookingSystem,
            busTripId: busSeatReservations.busTripId,
            customerId: busSeatReservations.customerId,
            customerName: customers.name, // جلب اسم العميل لكل مقعد
          })
            .from(busSeatReservations)
            .leftJoin(customers, eq(busSeatReservations.customerId, customers.id))
            .where(and(
              eq(busSeatReservations.bookingId, item.booking.id),
              eq(busSeatReservations.status, 'confirmed'),
              sql`${busSeatReservations.customerId} IS NOT NULL AND ${busSeatReservations.customerId} != 0` // استبعاد customerId = 0 أو null
            ))
            .all();

          if (seatsByBooking.length > 0) {
            transportSeats = seatsByBooking.map(seat => ({
              seatNumber: seat.seatNumber,
              bookingSystem: seat.bookingSystem || 'old',
              passengerName: seat.customerName || undefined, // إضافة اسم المسافر إذا كان مختلفاً عن العميل الرئيسي
            }));
            bookingSystem = seatsByBooking[0].bookingSystem || 'old';

            // إذا busTrip غير موجود، جلبه من أول مقعد
            if (!busTrip && seatsByBooking[0].busTripId) {
              busTrip = await db.select().from(busTrips).where(eq(busTrips.id, seatsByBooking[0].busTripId)).get() || null;
            }
          }
        }

        // طريقة 2: البحث بـ customerId إذا لم نجد بالطريقة الأولى - جلب جميع المقاعد
        // هذا مهم للحجوزات التي لها partnerId (شركة خارجية) ولكن قد يكون لها مقاعد في باصاتنا
        if (transportSeats.length === 0 && item.customer?.id) {
          // جلب رحلات الباص في نفس التاريخ
          const tripsOnDate = await db.select()
            .from(busTrips)
            .where(eq(busTrips.tripDate, targetDate as string))
            .all();

          for (const trip of tripsOnDate) {
            const seatsByCustomer = await db.select({
              seatNumber: busSeatReservations.seatNumber,
              bookingSystem: busSeatReservations.bookingSystem,
              busTripId: busSeatReservations.busTripId,
              customerId: busSeatReservations.customerId,
              customerName: customers.name, // جلب اسم العميل لكل مقعد
            })
              .from(busSeatReservations)
              .leftJoin(customers, eq(busSeatReservations.customerId, customers.id))
              .where(and(
                eq(busSeatReservations.customerId, item.customer.id),
                eq(busSeatReservations.busTripId, trip.id),
                eq(busSeatReservations.status, 'confirmed'),
                sql`${busSeatReservations.customerId} IS NOT NULL AND ${busSeatReservations.customerId} != 0` // استبعاد customerId = 0 أو null
              ))
              .all();

            if (seatsByCustomer.length > 0) {
              transportSeats = seatsByCustomer.map(seat => ({
                seatNumber: seat.seatNumber,
                bookingSystem: seat.bookingSystem || 'old',
                passengerName: seat.customerName || undefined, // إضافة اسم المسافر
              }));
              bookingSystem = seatsByCustomer[0].bookingSystem || 'old';
              busTrip = trip;
              break;
            }
          }
        }

        // ملاحظة: partnerId في bookings يشير إلى شريك النقل الخارجي للحجز
        // بينما partnerId في busSeatReservations يشير إلى شريك الباص (إذا كان الباص خارجي)
        // إذا كان الحجز له partnerId ولكن لم نجد مقاعد، ابحث في partnerSeatsMap
        if (transportSeats.length === 0 && item.booking.partnerId && busTrip) {
          const key = `${item.booking.partnerId}-${busTrip.id}`;
          const partnerSeats = partnerSeatsMap.get(key);
          if (partnerSeats && partnerSeats.length > 0) {
            transportSeats = partnerSeats;
            bookingSystem = partnerSeats[0].bookingSystem || 'old';
          }
        }

        return {
          ...item,
          busTrip,
          transportSeats, // مصفوفة من جميع المقاعد
          transportSeat: transportSeats.length > 0 ? transportSeats[0].seatNumber : null, // للتوافق مع الكود القديم
          bookingSystem,
        };
      })
    );

    // 3. إضافة حجوزات B2B التي لها نفس تاريخ الرحلة (إذا كانت متاحة)
    let b2bResults: any[] = [];
    if (b2bTransportBookings && companies) {
      try {
        // جلب رحلات الباص في نفس التاريخ
        const tripsOnDate = await db.select()
          .from(busTrips)
          .where(eq(busTrips.tripDate, targetDate as string))
          .all();

        const tripIds = tripsOnDate.map(t => t.id);

        if (tripIds.length > 0) {
          const b2bBookings = await db.select({
            b2bBooking: b2bTransportBookings,
            company: companies,
            busTrip: busTrips,
          })
            .from(b2bTransportBookings)
            .leftJoin(companies, eq(b2bTransportBookings.companyId, companies.id))
            .leftJoin(busTrips, eq(b2bTransportBookings.busTripId, busTrips.id))
            .where(
              and(
                inArray(b2bTransportBookings.busTripId, tripIds),
                eq(b2bTransportBookings.status, 'confirmed')
              )
            )
            .all();

          // تحويل حجوزات B2B إلى نفس شكل حجوزات العادية
          b2bResults = b2bBookings.map((b2bItem: any) => {
            const b2b = b2bItem.b2bBooking;
            let transportSeats: Array<{ seatNumber: string; bookingSystem: string; passengerName?: string }> = [];

            // تحليل passengers JSON
            let passengers: Array<{ name: string; phone?: string; seatNumber: string }> = [];
            if (b2b.passengers) {
              try {
                passengers = JSON.parse(b2b.passengers);
              } catch (e) {
                console.error('Error parsing passengers JSON:', e);
              }
            }

            // إذا كان هناك passengers، استخدمها
            if (passengers.length > 0) {
              transportSeats = passengers.map((p: any) => ({
                seatNumber: p.seatNumber || b2b.seatNumber,
                bookingSystem: 'new',
                passengerName: p.name,
              }));
            } else {
              // إذا لم يكن هناك passengers، استخدم seatNumber أو seatNumbers
              let seatNumbers: string[] = [];
              try {
                if (b2b.seatNumbers) {
                  seatNumbers = JSON.parse(b2b.seatNumbers);
                } else if (b2b.seatNumber) {
                  seatNumbers = [b2b.seatNumber];
                }
              } catch (e) {
                console.error('Error parsing seatNumbers JSON:', e);
                // Fallback to seatNumber if parsing fails
                if (b2b.seatNumber) {
                  seatNumbers = [b2b.seatNumber];
                }
              }

              transportSeats = seatNumbers.map((seat: string) => ({
                seatNumber: seat,
                bookingSystem: 'new',
                passengerName: b2b.customerName,
              }));
            }

            return {
              booking: {
                id: `b2b-${b2b.id}`,
                bookingCode: b2b.receiptNumber || `B2B-${b2b.id}`,
                tripDate: b2bItem.busTrip?.tripDate || targetDate,
                location: b2bItem.busTrip?.routeTo || '-',
                hotelId: null,
                customHotelName: null,
                adultsCount: transportSeats.length,
                childrenCount: 0,
                roomsCount: 0,
                nights: 0,
                roomType: null,
                boardType: null,
                totalPrice: b2b.sellingPrice,
                paidAmount: b2b.paidAmount || 0,
                remainingAmount: b2b.remainingAmount || 0,
                status: b2b.status === 'confirmed' ? 'confirmed' : 'pending',
                customerId: null,
                employeeId: null,
                busTripId: b2b.busTripId,
                partnerId: null,
              },
              customer: {
                id: null,
                name: b2b.customerName,
                phone1: b2b.customerPhone,
                phone: b2b.customerPhone,
              },
              hotel: null,
              busTrip: b2bItem.busTrip,
              partner: null, // حجوزات B2B لا تستخدم partners (شركات النقل الخارجية)
              company: b2bItem.company ? { // الشركة B2B (من جدول companies)
                id: b2bItem.company.id,
                name: b2bItem.company.name,
              } : null,
              employee: null,
              customHotelName: null,
              transportSeats,
              transportSeat: transportSeats.length > 0 ? transportSeats[0].seatNumber : null,
              bookingSystem: 'new',
              isB2B: true,
              b2bBookingId: b2b.id,
              passengers: passengers.length > 0 ? passengers : null,
            };
          });
        }
      } catch (error: any) {
        console.error('Error fetching B2B bookings:', error.message);
        console.error('Error stack:', error.stack);
        // لا نوقف العملية إذا فشل جلب B2B bookings
      }
    } else {
      console.log('ℹ️ B2B bookings not available - skipping B2B data');
    }

    // دمج النتائج مع B2B bookings
    const allResults = [...resultsWithTransport, ...b2bResults];

    res.json({
      success: true,
      data: allResults,
    });
  } catch (error: any) {
    console.error('❌ Get upcoming trips error:', error);
    console.error('Error details:', {
      message: error.message,
      stack: error.stack,
      name: error.name,
    });
    res.status(500).json({
      error: 'Failed to get upcoming trips',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get single booking
router.get('/:id', authenticate, authorize('bookings', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const result = await db.select({
      booking: bookings,
      customer: customers,
      employee: users,
      hotel: hotels,
      package: packagesSchema,
    })
      .from(bookings)
      .leftJoin(customers, eq(bookings.customerId, customers.id))
      .leftJoin(users, eq(bookings.employeeId, users.id))
      .leftJoin(hotels, eq(bookings.hotelId, hotels.id))
      .leftJoin(packagesSchema, eq(bookings.packageId, packagesSchema.id))
      .where(eq(bookings.id, parseInt(id)))
      .get();

    if (!result) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }

    // جلب الغرف المتعددة
    const rooms = await db.select()
      .from(bookingRooms)
      .where(eq(bookingRooms.bookingId, parseInt(id)))
      .all();

    res.json({
      success: true,
      data: {
        ...result,
        bookingRooms: rooms.length > 0 ? rooms : (result.booking.roomType ? [{ roomType: result.booking.roomType, boardType: result.booking.boardType || '', adultsCount: result.booking.adultsCount || 1, childrenCount: result.booking.childrenCount || 0 }] : []),
        rooms: rooms.length > 0 ? rooms : (result.booking.roomType ? [{ roomType: result.booking.roomType, boardType: result.booking.boardType || '', adultsCount: result.booking.adultsCount || 1, childrenCount: result.booking.childrenCount || 0 }] : []),
      },
    });
  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({ error: 'Failed to get booking' });
  }
});

// Create booking
router.post('/', authenticate, authorize('bookings', 'create'), validate(createBookingSchema), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = req.body;

    // Create or get customer
    let customerId = data.customerId;
    let customerCode = '';

    if (!customerId) {
      // Create new customer
      customerCode = generateCustomerCode();
      const newCustomer = await db.insert(customers).values({
        customerCode,
        name: data.customerName,
        phone1: data.customerPhone1,
        phone2: data.customerPhone2,
      }).returning();
      customerId = newCustomer[0].id;
      customerCode = newCustomer[0].customerCode;
    } else {
      const existingCustomer = await db.select().from(customers).where(eq(customers.id, customerId)).get();
      customerCode = existingCustomer!.customerCode;
    }

    // Calculate total
    const totalPrice = calculateBookingTotal({
      adultsCount: data.adultsCount,
      childrenCount: data.childrenCount,
      basePricePp: data.basePricePp,
      childPrice: data.childPrice,
      baseBusSeats: data.baseBusSeats,
      baseBusSeatPrice: data.baseBusSeatPrice,
      extraBusSeats: data.extraBusSeats,
      extraBusSeatPrice: data.extraBusSeatPrice,
      discountAmount: data.discountAmount,
    });

    const remainingAmount = totalPrice - data.paidAmount;

    // حساب الحالة تلقائياً بناءً على المبلغ المدفوع
    const autoStatus = calculateBookingStatus(totalPrice, data.paidAmount);
    const finalStatus = data.status || autoStatus; // يمكن التحكم يدوياً

    const bookingCode = generateBookingCode();

    const newBooking = await db.insert(bookings).values({
      bookingCode,
      customerId,
      customerCode,
      employeeId: data.employeeId,
      partnerId: data.partnerId,
      packageId: data.packageId,
      tripDate: data.tripDate,
      location: data.location,
      hotelId: data.hotelId,
      customHotelName: data.customHotelName || null, // فندق يدوي
      nights: data.nights,
      adultsCount: data.adultsCount,
      childrenCount: data.childrenCount,
      basePricePp: data.basePricePp,
      childPrice: data.childPrice,
      baseBusSeats: data.baseBusSeats,
      baseBusSeatPrice: data.baseBusSeatPrice,
      extraBusSeats: data.extraBusSeats,
      extraBusSeatPrice: data.extraBusSeatPrice,
      roomsCount: data.roomsCount,
      totalPrice,
      paidAmount: data.paidAmount,
      remainingAmount,
      discountAmount: data.discountAmount,
      paymentMethod: data.paymentMethod,
      paymentMethodId: data.paymentMethodId,
      busCollection: data.busCollection,
      expensesTotal: data.expensesTotal,
      expensesDetails: data.expensesDetails,
      status: finalStatus, // حالة ذكية تلقائية
      notes: data.notes,
      roomType: data.roomType || null,
      boardType: data.boardType || null,
    }).returning();

    const bookingId = newBooking[0].id;

    // حفظ الغرف المتعددة إذا كانت موجودة
    if (data.rooms && Array.isArray(data.rooms) && data.rooms.length > 0) {
      const roomsToInsert = data.rooms.map((room: any) => ({
        bookingId,
        roomType: room.roomType,
        boardType: room.boardType,
      }));
      await db.insert(bookingRooms).values(roomsToInsert);
      console.log(`✅ Saved ${roomsToInsert.length} rooms for booking ${bookingCode}`);
    } else if (data.roomType && data.boardType) {
      // للتوافق مع النظام القديم - حفظ غرفة واحدة
      await db.insert(bookingRooms).values({
        bookingId,
        roomType: data.roomType,
        boardType: data.boardType,
      });
      console.log(`✅ Saved single room for booking ${bookingCode} (legacy)`);
    }

    // ✅ إنشاء إيصال للحجز
    let receiptNumber: string | null = null;
    try {
      const customer = await db.select().from(customers).where(eq(customers.id, customerId)).get();
      receiptNumber = await createReceipt({
        sourceType: 'booking',
        sourceId: bookingId,
        customerName: customer?.name || data.customerName || 'عميل',
        customerPhone: customer?.phone1 || data.customerPhone1 || null,
        amount: totalPrice,
        bookingDetails: {
          bookingCode,
          location: data.location,
          tripDate: data.tripDate,
          nights: data.nights,
          adultsCount: data.adultsCount,
          childrenCount: data.childrenCount,
          totalPrice,
          paidAmount: data.paidAmount,
          remainingAmount,
        },
        createdBy: req.user?.id,
      });

      // تحديث الحجز برقم الإيصال
      await db
        .update(bookings)
        .set({ receiptNumber })
        .where(eq(bookings.id, bookingId));

      console.log(`✅ Created receipt ${receiptNumber} for booking ${bookingCode}`);
    } catch (receiptError: any) {
      console.error('⚠️ Failed to create receipt for booking:', receiptError);
      // لا نوقف العملية - الحجز تم بنجاح، فقط الإيصال فشل
    }

    if (data.paidAmount > 0) {
      console.log(`🧾 Booking ${bookingCode} contains upfront payment (${data.paidAmount} ج). Awaiting accountant transfer approval.`);
    }

    res.status(201).json({
      success: true,
      data: {
        ...newBooking[0],
        receiptNumber, // إضافة رقم الإيصال في الرد
      },
      message: autoStatus !== finalStatus
        ? `تم إنشاء الحجز (الحالة المقترحة: ${autoStatus}, الحالة المختارة: ${finalStatus})`
        : 'تم إنشاء الحجز بنجاح',
    });
  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({ error: 'Failed to create booking' });
  }
});

// Update booking
router.put('/:id', authenticate, authorize('bookings', 'update'), validate(updateBookingSchema), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const data = req.body;
    console.log(`📝 Update booking ${id} request:`, JSON.stringify(data, null, 2));

    const existing = await db.select().from(bookings).where(eq(bookings.id, parseInt(id))).get();

    if (!existing) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }

    // Recalculate if pricing fields changed
    let totalPrice = existing.totalPrice;
    let remainingAmount = existing.remainingAmount;

    if (
      data.adultsCount !== undefined ||
      data.childrenCount !== undefined ||
      data.basePricePp !== undefined ||
      data.childPrice !== undefined ||
      data.baseBusSeats !== undefined ||
      data.baseBusSeatPrice !== undefined ||
      data.extraBusSeats !== undefined ||
      data.extraBusSeatPrice !== undefined ||
      data.discountAmount !== undefined
    ) {
      totalPrice = calculateBookingTotal({
        adultsCount: data.adultsCount ?? existing.adultsCount,
        childrenCount: data.childrenCount ?? existing.childrenCount,
        basePricePp: data.basePricePp ?? existing.basePricePp,
        childPrice: data.childPrice ?? existing.childPrice,
        baseBusSeats: data.baseBusSeats ?? existing.baseBusSeats,
        baseBusSeatPrice: data.baseBusSeatPrice ?? existing.baseBusSeatPrice,
        extraBusSeats: data.extraBusSeats ?? existing.extraBusSeats,
        extraBusSeatPrice: data.extraBusSeatPrice ?? existing.extraBusSeatPrice,
        discountAmount: data.discountAmount ?? existing.discountAmount,
      });

      remainingAmount = totalPrice - (data.paidAmount ?? existing.paidAmount);
    }

    // Filter only valid booking fields (prevent Drizzle errors)
    // NOTE: customerName, customerPhone1, customerPhone2 are NOT booking fields!
    // They belong to the customers table and should be handled separately
    const allowedFields = [
      'employeeId', 'partnerId', 'packageId', 'tripDate', 'location', 'hotelId', 'customHotelName',
      'nights', 'adultsCount', 'childrenCount', 'basePricePp', 'childPrice',
      'baseBusSeats', 'baseBusSeatPrice', 'extraBusSeats', 'extraBusSeatPrice',
      'roomsCount', 'discountAmount', 'paidAmount', 'paymentMethod', 'paymentMethodId',
      'busCollection', 'expensesTotal', 'expensesDetails', 'status', 'notes',
      'roomType', 'boardType'
    ];

    const filteredData: any = {};
    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        filteredData[field] = data[field];
      }
    }

    // Handle customer fields separately if they changed
    if (data.customerName || data.customerPhone1 || data.customerPhone2) {
      try {
        const customerUpdateData: any = {};
        if (data.customerName !== undefined) customerUpdateData.name = data.customerName;
        if (data.customerPhone1 !== undefined) customerUpdateData.phone1 = data.customerPhone1;
        if (data.customerPhone2 !== undefined) customerUpdateData.phone2 = data.customerPhone2;

        if (Object.keys(customerUpdateData).length > 0 && existing.customerId) {
          await db.update(customers)
            .set({
              ...customerUpdateData,
              updatedAt: new Date().toISOString(),
            })
            .where(eq(customers.id, existing.customerId));
          console.log(`✅ Updated customer ${existing.customerId} data`);
        }
      } catch (customerError) {
        console.error('⚠️ Failed to update customer data:', customerError);
        // لا نفشل الحجز بسبب تحديث بيانات العميل
      }
    }

    // ✅ التأكد من وجود إيصال للحجز (إنشاء واحد إذا لم يكن موجوداً)
    let receiptNumber = existing.receiptNumber;
    if (!receiptNumber) {
      try {
        // التحقق من وجود إيصال في جدول الإيصالات
        receiptNumber = await getReceiptNumber('booking', parseInt(id));

        if (!receiptNumber) {
          // إنشاء إيصال جديد
          const customer = await db.select().from(customers).where(eq(customers.id, existing.customerId)).get();
          receiptNumber = await createReceipt({
            sourceType: 'booking',
            sourceId: parseInt(id),
            customerName: customer?.name || 'عميل',
            customerPhone: customer?.phone1 || undefined,
            amount: totalPrice,
            bookingDetails: {
              bookingCode: existing.bookingCode,
              location: filteredData.location || existing.location,
              tripDate: filteredData.tripDate || existing.tripDate,
              nights: filteredData.nights || existing.nights,
              adultsCount: filteredData.adultsCount ?? existing.adultsCount,
              childrenCount: filteredData.childrenCount ?? existing.childrenCount,
              totalPrice,
              paidAmount: filteredData.paidAmount ?? existing.paidAmount,
              remainingAmount,
            },
            createdBy: req.user?.id,
          });
        }

        // تحديث الحجز برقم الإيصال
        filteredData.receiptNumber = receiptNumber;
        console.log(`✅ Created/updated receipt ${receiptNumber} for booking ${existing.bookingCode}`);
      } catch (receiptError: any) {
        console.error('⚠️ Failed to create receipt for booking:', receiptError);
        // لا نوقف العملية - التحديث تم بنجاح، فقط الإيصال فشل
      }
    }

    const updated = await db.update(bookings)
      .set({
        ...filteredData,
        totalPrice,
        remainingAmount,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(bookings.id, parseInt(id)))
      .returning();

    // تحديث الغرف المتعددة إذا كانت موجودة
    if (data.rooms && Array.isArray(data.rooms)) {
      // حذف الغرف القديمة
      await db.delete(bookingRooms).where(eq(bookingRooms.bookingId, parseInt(id)));

      // إضافة الغرف الجديدة
      if (data.rooms.length > 0) {
        const roomsToInsert = data.rooms.map((room: any) => ({
          bookingId: parseInt(id),
          roomType: room.roomType,
          boardType: room.boardType,
        }));
        await db.insert(bookingRooms).values(roomsToInsert);
        console.log(`✅ Updated ${roomsToInsert.length} rooms for booking ${id}`);
      }
    }

    res.json({
      success: true,
      data: {
        ...updated[0],
        receiptNumber: receiptNumber || updated[0].receiptNumber, // إضافة رقم الإيصال في الرد
      },
      message: 'تم تحديث الحجز بنجاح',
    });
  } catch (error) {
    console.error('Update booking error:', error);
    res.status(500).json({ error: 'Failed to update booking' });
  }
});

// Delete booking (Admin Only - Dangerous Operation!)
router.delete('/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Import adminOnly middleware
    const { adminOnly } = await import('../middleware/auth.js');

    // Check if user is Admin - if not, will return 403
    await new Promise<void>((resolve, reject) => {
      adminOnly(req, res, () => resolve());
    });

    // If we reach here, user is Admin
    const { id } = req.params;

    const booking = await db.select().from(bookings).where(eq(bookings.id, parseInt(id))).get();

    if (!booking) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }

    console.log(`🗑️ Deleting booking #${id} (${booking.bookingCode})`);

    // SMART DELETE with TRANSACTION: Reverse transactions and delete all related data
    // If anything fails, everything rolls back - ensures financial integrity

    const { accountTransactions, paymentMethods, payments } = await import('../db/schema/index.js');

    // SQLite doesn't support nested transactions, so we'll use a try-catch with manual rollback
    const transactionsToReverse: Array<{ method: any; originalBalance: number; newBalance: number }> = [];

    try {
      // 1. Get all transactions related to this booking
      const transactions = await db
        .select()
        .from(accountTransactions)
        .where(
          and(
            eq(accountTransactions.referenceType, 'booking'),
            eq(accountTransactions.referenceId, parseInt(id))
          )
        )
        .all();

      console.log(`  Found ${transactions.length} transactions to reverse`);

      // 2. Reverse each transaction (update balances)
      for (const txn of transactions) {
        const paymentMethod = await db
          .select()
          .from(paymentMethods)
          .where(eq(paymentMethods.id, txn.paymentMethodId))
          .get();

        if (paymentMethod) {
          // Calculate new balance
          const newBalance = txn.type === 'in'
            ? paymentMethod.currentBalance - txn.amount  // If it was income, subtract it
            : paymentMethod.currentBalance + txn.amount; // If it was expense, add it back

          // Store for potential rollback
          transactionsToReverse.push({
            method: paymentMethod,
            originalBalance: paymentMethod.currentBalance,
            newBalance: newBalance
          });

          // Update balance
          await db
            .update(paymentMethods)
            .set({
              currentBalance: newBalance,
              updatedAt: new Date().toISOString(),
            })
            .where(eq(paymentMethods.id, txn.paymentMethodId));

          console.log(`  ✅ Reversed ${txn.type} transaction: ${txn.amount} ج from ${paymentMethod.name}`);
          console.log(`     Balance: ${paymentMethod.currentBalance} → ${newBalance}`);
        }
      }

      // 3. Delete transactions
      if (transactions.length > 0) {
        await db
          .delete(accountTransactions)
          .where(
            and(
              eq(accountTransactions.referenceType, 'booking'),
              eq(accountTransactions.referenceId, parseInt(id))
            )
          );
        console.log(`  ✅ Deleted ${transactions.length} transactions`);
      }

      // 4. Delete notifications (if any)
      const { notifications } = await import('../db/schema/index.js');
      await db.delete(notifications).where(eq(notifications.relatedBookingId, parseInt(id)));
      console.log(`  ✅ Deleted notifications`);

      // 5. Delete booking cancellations (if any)
      const { bookingCancellations } = await import('../db/schema/index.js');
      await db.delete(bookingCancellations).where(eq(bookingCancellations.bookingId, parseInt(id)));
      console.log(`  ✅ Deleted booking cancellations`);

      // 6. Delete payments (CASCADE will handle this automatically, but let's be explicit)
      await db.delete(payments).where(eq(payments.bookingId, parseInt(id)));
      console.log(`  ✅ Deleted payments`);

      // 7. Delete booking items (if table exists - has CASCADE anyway)
      // Skip if table doesn't exist - not critical
      try {
        const { bookingItems } = await import('../db/schema/index.js');
        await db.delete(bookingItems).where(eq(bookingItems.bookingId, parseInt(id)));
        console.log(`  ✅ Deleted booking items`);
      } catch (itemsError: any) {
        if (itemsError.code === 'SQLITE_ERROR' && itemsError.message?.includes('no such table')) {
          console.log(`  ⚠️  Booking items table not found (skipped)`);
        } else {
          throw itemsError; // Re-throw if it's a different error
        }
      }

      // 8. Finally, delete the booking
      await db.delete(bookings).where(eq(bookings.id, parseInt(id)));
      console.log(`  ✅ Booking deleted`);

      res.json({
        success: true,
        message: 'Booking and all related data deleted successfully. Financial transactions have been reversed.',
      });

    } catch (deleteError) {
      // ROLLBACK: Restore all balances
      console.error('❌ Error during delete, rolling back balance changes...');

      for (const reversal of transactionsToReverse) {
        try {
          await db
            .update(paymentMethods)
            .set({
              currentBalance: reversal.originalBalance,
              updatedAt: new Date().toISOString(),
            })
            .where(eq(paymentMethods.id, reversal.method.id));
          console.log(`  🔄 Rolled back ${reversal.method.name}: ${reversal.newBalance} → ${reversal.originalBalance}`);
        } catch (rollbackError) {
          console.error(`  ❌ Failed to rollback ${reversal.method.name}:`, rollbackError);
        }
      }

      throw deleteError; // Re-throw to be caught by outer catch
    }

  } catch (error) {
    console.error('Delete booking error:', error);
    res.status(500).json({
      error: 'Failed to delete booking',
      details: (error as Error).message
    });
  }
});

// Get bookings statistics for dashboard
router.get('/stats/summary', authenticate, authorize('bookings', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const today = new Date().toISOString().split('T')[0];

    // 1. إجمالي حجوزات اليوم
    const todayBookings = await db
      .select({ count: sql<number>`count(*)` })
      .from(bookings)
      .where(
        and(
          sql`date(${bookings.createdAt}) = ${today}`,
          sql`${bookings.status} != 'cancelled'`
        )
      )
      .get();

    // 2. إجمالي الإيرادات (totalPrice) لليوم
    const todayRevenue = await db
      .select({ total: sql<number>`COALESCE(SUM(${bookings.totalPrice}), 0)` })
      .from(bookings)
      .where(
        and(
          sql`date(${bookings.createdAt}) = ${today}`,
          sql`${bookings.status} != 'cancelled'`
        )
      )
      .get();

    // 3. إجمالي التحصيلات (paidAmount) لليوم
    const todayCollections = await db
      .select({ total: sql<number>`COALESCE(SUM(${bookings.paidAmount}), 0)` })
      .from(bookings)
      .where(
        and(
          sql`date(${bookings.createdAt}) = ${today}`,
          sql`${bookings.status} != 'cancelled'`
        )
      )
      .get();

    // 4. مدفوعات معلقة (إجمالي المتبقي من الحجوزات الغير مسددة)
    const pendingPayments = await db
      .select({
        total: sql<number>`COALESCE(SUM(${bookings.remainingAmount}), 0)`,
        count: sql<number>`count(*)`
      })
      .from(bookings)
      .where(
        and(
          sql`${bookings.remainingAmount} > 0`,
          sql`${bookings.status} NOT IN ('cancelled', 'paid')`
        )
      )
      .get();

    // 5. تحويلات الإدارات المعلقة (إلى إدارة الحجوزات)
    let pendingTransfers = { count: 0 };
    try {
      const { departmentTransfers } = await import('../db/schema/department-transfers.js');
      const transfersResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(departmentTransfers)
        .where(
          and(
            eq(departmentTransfers.targetDepartment, 'bookings'),
            eq(departmentTransfers.status, 'pending')
          )
        )
        .get();
      pendingTransfers = transfersResult || { count: 0 };
    } catch (e) {
      console.warn('Could not fetch pending transfers:', e);
    }

    res.json({
      success: true,
      data: {
        todayBookingsCount: todayBookings?.count || 0,
        todayRevenue: todayRevenue?.total || 0,
        todayCollections: todayCollections?.total || 0,
        pendingPaymentsAmount: pendingPayments?.total || 0,
        pendingPaymentsCount: pendingPayments?.count || 0,
        pendingTransfersCount: pendingTransfers?.count || 0,
      },
    });
  } catch (error: any) {
    console.error('Get bookings stats error:', error);
    res.status(500).json({ error: 'Failed to get bookings stats' });
  }
});

export default router;



