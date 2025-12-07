import { Router, Response } from 'express';
import { db, sqlite } from '../db/index.js';
import { b2bTransportBookings, b2bHajjUmrahVisaBookings, b2bFlightBookings, b2bRoomBookings, companies } from '../db/schema/index.js';
import { eq, desc, and, sql, isNull, inArray } from 'drizzle-orm';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';
import { createReceipt } from '../utils/receipt-generator.js';
import { generateCompanyCode } from '../utils/code-generator.js';
import { busTrips, buses } from '../db/schema/buses.js';
import { busSeatReservations } from '../db/schema/bus-seats.js';

const router = Router();

// Helper function to create or get company
async function getOrCreateCompany(companyId: number | undefined, companyName: string | undefined): Promise<number> {
  if (companyId) {
    return companyId;
  }
  
  if (!companyName) {
    throw new Error('الشركة مطلوبة');
  }
  
  // Check if company already exists by name
  const existingCompany = await db
    .select()
    .from(companies)
    .where(eq(companies.name, companyName))
    .get();
  
  if (existingCompany) {
    return existingCompany.id;
  }
  
  // Create new company using raw SQL to handle company_code properly
  const companyCode = generateCompanyCode();
  
  // Use raw SQLite to insert with company_code (handles NOT NULL constraint)
  // Always use raw SQL to ensure company_code is included if column exists
  try {
    // Check if company_code column exists and is NOT NULL
    const tableInfo = sqlite.prepare("PRAGMA table_info(companies)").all() as any[];
    const companyCodeCol = tableInfo.find((col: any) => col.name === 'company_code');
    const hasCompanyCodeNotNull = companyCodeCol && companyCodeCol.notnull === 1;
    
    console.log('🔍 Company code column check:', { 
      exists: !!companyCodeCol, 
      notnull: hasCompanyCodeNotNull,
      companyName 
    });
    
    if (hasCompanyCodeNotNull) {
      // Column exists and is NOT NULL, insert with company_code using raw SQL
      console.log('✅ Inserting company with company_code:', companyCode);
      const stmt = sqlite.prepare('INSERT INTO companies (name, type, is_active, company_code) VALUES (?, ?, ?, ?)');
      const result = stmt.run(companyName, 'agent', 1, companyCode);
      const lastInsertId = result.lastInsertRowid as number;
      
      console.log('✅ Company created with ID:', lastInsertId);
      
      if (lastInsertId) {
        return lastInsertId;
      }
      
      // Fallback: query for the company
      const inserted = await db.select().from(companies).where(eq(companies.name, companyName)).get();
      if (inserted) {
        return inserted.id;
      }
      
      throw new Error('Failed to get created company ID');
    } else {
      // Column doesn't exist or is nullable, try drizzle insert first
      console.log('⚠️ company_code column is nullable or doesn\'t exist, trying drizzle insert');
      try {
        const [newCompany] = await db
          .insert(companies)
          .values({
            name: companyName,
            type: 'agent',
            isActive: 1,
          })
          .returning();
        console.log('✅ Company created with drizzle:', newCompany.id);
        return newCompany.id;
      } catch (drizzleErr: any) {
        // If drizzle fails with NOT NULL, use raw SQL
        if (drizzleErr.message?.includes('NOT NULL constraint failed: companies.company_code')) {
          console.log('⚠️ Drizzle failed, retrying with raw SQL and company_code');
          const stmt = sqlite.prepare('INSERT INTO companies (name, type, is_active, company_code) VALUES (?, ?, ?, ?)');
          const result = stmt.run(companyName, 'agent', 1, companyCode);
          const lastInsertId = result.lastInsertRowid as number;
          
          if (lastInsertId) {
            return lastInsertId;
          }
          
          const inserted = await db.select().from(companies).where(eq(companies.name, companyName)).get();
          if (inserted) {
            return inserted.id;
          }
          
          throw new Error('Failed to get created company ID');
        } else {
          throw drizzleErr;
        }
      }
    }
  } catch (err: any) {
    // If error is NOT NULL constraint, try with company_code using raw SQL
    if (err.message?.includes('NOT NULL constraint failed: companies.company_code')) {
      console.log('⚠️ NOT NULL constraint detected, creating with raw SQL and company_code');
      try {
        const stmt = sqlite.prepare('INSERT INTO companies (name, type, is_active, company_code) VALUES (?, ?, ?, ?)');
        const result = stmt.run(companyName, 'agent', 1, companyCode);
        const lastInsertId = result.lastInsertRowid as number;
        
        console.log('✅ Company created with raw SQL, ID:', lastInsertId);
        
        if (lastInsertId) {
          return lastInsertId;
        }
        
        // Fallback: query for the company
        const inserted = await db.select().from(companies).where(eq(companies.name, companyName)).get();
        if (inserted) {
          return inserted.id;
        }
        
        throw new Error('Failed to get created company ID');
      } catch (sqlErr: any) {
        console.error('❌ Error creating company with raw SQL:', sqlErr);
        throw sqlErr;
      }
    } else {
      // Re-throw other errors
      console.error('❌ Error creating company:', err);
      throw err;
    }
  }
}

// ==========================================
// B2B TRANSPORT BOOKINGS
// ==========================================

// Create B2B Transport Booking
router.post(
  '/transport/bookings',
  authenticate,
  authorize('buses', 'create'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const {
        companyId,
        companyName,
        customerName,
        customerPhone,
        busTripId,
        seatNumbers, // Array of seat numbers
        sellingPrice,
        paidAmount,
        notes,
        passengers, // Array of passengers: [{name, phone, seatNumber}, ...]
      } = req.body;

      // Validation
      if (!customerName) {
        res.status(400).json({ error: 'اسم العميل مطلوب' });
        return;
      }

      if (!busTripId) {
        res.status(400).json({ error: 'الرحلة مطلوبة' });
        return;
      }

      if (!seatNumbers || !Array.isArray(seatNumbers) || seatNumbers.length === 0) {
        res.status(400).json({ error: 'يرجى اختيار مقعد واحد على الأقل' });
        return;
      }

      if (!sellingPrice || sellingPrice <= 0) {
        res.status(400).json({ error: 'سعر البيع مطلوب' });
        return;
      }

      // Get or create company
      const finalCompanyId = await getOrCreateCompany(companyId, companyName);

      // Check if seats are available
      const existingReservations = await db
        .select()
        .from(busSeatReservations)
        .where(
          and(
            eq(busSeatReservations.busTripId, busTripId),
            eq(busSeatReservations.status, 'confirmed')
          )
        )
        .all();

      const reservedSeats = existingReservations.map((r) => r.seatNumber);
      const conflictingSeats = seatNumbers.filter((seat: string) => reservedSeats.includes(seat));

      if (conflictingSeats.length > 0) {
        res.status(400).json({
          error: `المقاعد التالية محجوزة بالفعل: ${conflictingSeats.join(', ')}`,
        });
        return;
      }

      // Get trip details
      const tripDetails = await db
        .select({
          trip: busTrips,
          bus: buses,
        })
        .from(busTrips)
        .leftJoin(buses, eq(busTrips.busId, buses.id))
        .where(eq(busTrips.id, busTripId))
        .get();

      if (!tripDetails) {
        res.status(404).json({ error: 'الرحلة غير موجودة' });
        return;
      }

      // Calculate amounts
      const totalAmount = sellingPrice * seatNumbers.length;
      const remainingAmount = totalAmount - (paidAmount || 0);

      // Prepare passengers data
      let passengersData = null;
      let finalSeatNumbers = seatNumbers;
      
      if (passengers && Array.isArray(passengers) && passengers.length > 0) {
        // Use provided passengers data - use seat numbers from passengers array
        const passengersWithSeats = passengers.map((p: any) => ({
          name: p.name || '',
          phone: p.phone || null,
          seatNumber: p.seatNumber || '',
        }));
        
        // Extract seat numbers from passengers data
        finalSeatNumbers = passengersWithSeats
          .map(p => p.seatNumber)
          .filter(seat => seat && seat !== '');
        
        // If no seat numbers from passengers, fall back to seatNumbers array
        if (finalSeatNumbers.length === 0) {
          finalSeatNumbers = seatNumbers;
          // Update passengers with seat numbers from array
          passengersWithSeats.forEach((p: any, index: number) => {
            if (!p.seatNumber && seatNumbers[index]) {
              p.seatNumber = seatNumbers[index];
            }
          });
        }
        
        passengersData = JSON.stringify(passengersWithSeats);
        console.log('📋 Passengers data:', passengersData);
        console.log('🎫 Final seat numbers:', finalSeatNumbers);
      } else if (seatNumbers.length > 1) {
        // If multiple seats but no passengers data, create default structure
        passengersData = JSON.stringify(
          seatNumbers.map((seat: string, index: number) => ({
            name: index === 0 ? customerName : '',
            phone: index === 0 ? (customerPhone || null) : null,
            seatNumber: seat,
          }))
        );
      } else if (seatNumbers.length === 1) {
        // Single seat - create passenger data for it
        passengersData = JSON.stringify([{
          name: customerName,
          phone: customerPhone || null,
          seatNumber: seatNumbers[0],
        }]);
      }

      // Prepare booking values
      const bookingValues: any = {
        companyId: finalCompanyId,
        customerName,
        customerPhone: customerPhone || null,
        busTripId,
        seatNumber: finalSeatNumbers[0] || seatNumbers[0], // First seat as primary
        seatNumbers: JSON.stringify(finalSeatNumbers.length > 0 ? finalSeatNumbers : seatNumbers), // All seats as JSON
        sellingPrice,
        costPrice: 0, // Will be added by accountant
        paidAmount: paidAmount || 0,
        remainingAmount,
        status: 'confirmed',
        notes: notes || null,
        createdBy: req.user?.id,
      };

      // Add passengers field - try to add it, but don't fail if column doesn't exist
      if (passengersData) {
        try {
          bookingValues.passengers = passengersData;
        } catch (err) {
          console.warn('⚠️ Could not add passengers field:', err);
        }
      }
      
      console.log('💾 Booking values:', JSON.stringify(bookingValues, null, 2));

      // Create B2B Transport Booking
      const [booking] = await db
        .insert(b2bTransportBookings)
        .values(bookingValues)
        .returning();

      // Create receipt
      const receiptNumber = await createReceipt({
        sourceType: 'b2b_transport',
        sourceId: booking.id,
        companyId: finalCompanyId,
        customerName,
        customerPhone: customerPhone || null,
        amount: totalAmount,
        bookingDetails: {
          busTripId,
          seatNumbers,
          sellingPrice,
          routeFrom: tripDetails.trip?.routeFrom,
          routeTo: tripDetails.trip?.routeTo,
          tripDate: tripDetails.trip?.tripDate,
        },
        createdBy: req.user?.id,
      });

      // Update booking with receipt number
      await db
        .update(b2bTransportBookings)
        .set({ receiptNumber })
        .where(eq(b2bTransportBookings.id, booking.id));

      // Create bus seat reservations (for compatibility with bus system)
      // Use finalSeatNumbers if available, otherwise use seatNumbers
      const seatsToReserve = finalSeatNumbers.length > 0 ? finalSeatNumbers : seatNumbers;
      
      await Promise.all(
        seatsToReserve.map((seatNumber: string) =>
          db.insert(busSeatReservations).values({
            busTripId,
            customerId: 0, // B2B booking - no customer ID
            seatNumber,
            pricePerSeat: sellingPrice,
            bookingId: null,
            status: 'confirmed',
            bookingSystem: 'new',
            bookingType: 'agent_booking',
            createdBy: req.user?.id,
          })
        )
      );

      res.status(201).json({
        success: true,
        data: {
          ...booking,
          receiptNumber,
        },
        message: 'تم الحجز بنجاح',
      });
    } catch (error: any) {
      console.error('❌ Create B2B transport booking error:', error);
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        code: error.code,
        errno: error.errno,
        name: error.name,
      });
      
      // Check if error is about missing column
      if (error.message && error.message.includes('no such column: passengers')) {
        console.error('⚠️ passengers column does not exist in database!');
        console.error('💡 Please run the migration: npm run tsx src/db/run-passengers-migration.ts');
        
        res.status(500).json({ 
          error: 'حقل المسافرين غير موجود في قاعدة البيانات. يرجى تشغيل الـ migration.',
          details: 'Run: npm run tsx src/db/run-passengers-migration.ts',
        });
        return;
      }
      
      // Provide more detailed error message
      let errorMessage = 'فشل إنشاء الحجز';
      if (error.message) {
        errorMessage = error.message;
      } else if (error.code === 'SQLITE_CONSTRAINT') {
        errorMessage = 'خطأ في قاعدة البيانات - قد يكون الحقل غير موجود';
      }
      
      res.status(500).json({ 
        error: errorMessage,
        details: process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }
  }
);

// Get B2B Transport Bookings
router.get(
  '/transport/bookings',
  authenticate,
  authorize('buses', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { companyId } = req.query;

      let query = db
        .select({
          booking: b2bTransportBookings,
          company: companies,
          trip: busTrips,
          bus: buses,
        })
        .from(b2bTransportBookings)
        .leftJoin(companies, eq(b2bTransportBookings.companyId, companies.id))
        .leftJoin(busTrips, eq(b2bTransportBookings.busTripId, busTrips.id))
        .leftJoin(buses, eq(busTrips.busId, buses.id));

      if (companyId) {
        query = query.where(
          and(eq(b2bTransportBookings.companyId, parseInt(companyId as string)))
        ) as any;
      }

      const results = await (query as any).orderBy(desc(b2bTransportBookings.createdAt)).all();

      // Parse seat numbers
      const bookings = results.map((item: any) => ({
        ...item.booking,
        company: item.company,
        trip: item.trip,
        bus: item.bus,
        seatNumbers: item.booking.seatNumbers ? JSON.parse(item.booking.seatNumbers) : [item.booking.seatNumber],
      }));

      res.json({
        success: true,
        data: bookings,
      });
    } catch (error: any) {
      console.error('Get B2B transport bookings error:', error);
      console.error('Error details:', error.message, error.stack);
      res.status(500).json({ error: 'فشل جلب الحجوزات', details: error.message });
    }
  }
);

// ==========================================
// B2B HAJJ/UMRAH/VISA BOOKINGS
// ==========================================

// Create B2B Hajj/Umrah/Visa Booking
router.post(
  '/hajj-umrah-visa/bookings',
  authenticate,
  authorize('bookings', 'create'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const {
        companyId,
        companyName,
        customerName,
        customerPhone,
        passportNumber,
        bookingType,
        travelDate,
        returnDate,
        visaType,
        visaCountry,
        packageDetails,
        sellingPrice,
        paidAmount,
        notes,
      } = req.body;

      // Validation
      if (!customerName) {
        res.status(400).json({ error: 'اسم العميل مطلوب' });
        return;
      }

      if (!sellingPrice || sellingPrice <= 0) {
        res.status(400).json({ error: 'سعر البيع مطلوب' });
        return;
      }

      // Get or create company
      const finalCompanyId = await getOrCreateCompany(companyId, companyName);

      // Calculate amounts
      const remainingAmount = sellingPrice - (paidAmount || 0);

      // Create B2B Hajj/Umrah/Visa Booking
      const [booking] = await db
        .insert(b2bHajjUmrahVisaBookings)
        .values({
          companyId: finalCompanyId,
          customerName,
          customerPhone: customerPhone || null,
          passportNumber: passportNumber || null,
          bookingType,
          travelDate: travelDate || null,
          returnDate: returnDate || null,
          visaType: visaType || null,
          visaCountry: visaCountry || null,
          packageDetails: packageDetails || null,
          sellingPrice,
          costPrice: 0, // Will be added by accountant
          paidAmount: paidAmount || 0,
          remainingAmount,
          status: 'confirmed',
          notes: notes || null,
          createdBy: req.user?.id,
        })
        .returning();

      // Create receipt
      const receiptNumber = await createReceipt({
        sourceType: 'b2b_hajj_umrah_visa',
        sourceId: booking.id,
        companyId: finalCompanyId,
        customerName,
        customerPhone: customerPhone || null,
        amount: sellingPrice,
        bookingDetails: {
          bookingType,
          travelDate,
          returnDate,
          visaType,
          visaCountry,
          packageDetails,
        },
        createdBy: req.user?.id,
      });

      // Update booking with receipt number
      await db
        .update(b2bHajjUmrahVisaBookings)
        .set({ receiptNumber })
        .where(eq(b2bHajjUmrahVisaBookings.id, booking.id));

      res.status(201).json({
        success: true,
        data: {
          ...booking,
          receiptNumber,
        },
        message: 'تم الحجز بنجاح',
      });
    } catch (error: any) {
      console.error('Create B2B hajj/umrah/visa booking error:', error);
      res.status(500).json({ error: error.message || 'فشل إنشاء الحجز' });
    }
  }
);

// Get B2B Hajj/Umrah/Visa Bookings
router.get(
  '/hajj-umrah-visa/bookings',
  authenticate,
  authorize('bookings', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { companyId, bookingType } = req.query;

      let query = db
        .select({
          booking: b2bHajjUmrahVisaBookings,
          company: companies,
        })
        .from(b2bHajjUmrahVisaBookings)
        .leftJoin(companies, eq(b2bHajjUmrahVisaBookings.companyId, companies.id));

      const conditions = [];
      if (companyId) {
        conditions.push(eq(b2bHajjUmrahVisaBookings.companyId, parseInt(companyId as string)));
      }
      if (bookingType) {
        conditions.push(eq(b2bHajjUmrahVisaBookings.bookingType, bookingType as string));
      }

      if (conditions.length > 0) {
        query = query.where(and(...conditions)) as any;
      }

      const results = await (query as any).orderBy(desc(b2bHajjUmrahVisaBookings.createdAt)).all();

      const bookings = results.map((item: any) => ({
        ...item.booking,
        company: item.company,
      }));

      res.json({
        success: true,
        data: bookings,
      });
    } catch (error: any) {
      console.error('Get B2B hajj/umrah/visa bookings error:', error);
      res.status(500).json({ error: 'فشل جلب الحجوزات' });
    }
  }
);

// ==========================================
// B2B FLIGHT BOOKINGS
// ==========================================

// Create B2B Flight Booking
router.post(
  '/flight/bookings',
  authenticate,
  authorize('bookings', 'create'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const {
        companyId,
        companyName,
        customerName,
        customerPhone,
        passportNumber,
        flightDetails,
        departureDate,
        returnDate,
        isRoundTrip,
        sellingPrice,
        paidAmount,
        notes,
      } = req.body;

      // Validation
      if (!customerName) {
        res.status(400).json({ error: 'اسم العميل مطلوب' });
        return;
      }

      if (!sellingPrice || sellingPrice <= 0) {
        res.status(400).json({ error: 'سعر البيع مطلوب' });
        return;
      }

      // Get or create company
      const finalCompanyId = await getOrCreateCompany(companyId, companyName);

      // Calculate amounts
      const remainingAmount = sellingPrice - (paidAmount || 0);

      // Create B2B Flight Booking
      const [booking] = await db
        .insert(b2bFlightBookings)
        .values({
          companyId: finalCompanyId,
          customerName,
          customerPhone: customerPhone || null,
          passportNumber: passportNumber || null,
          flightDetails: flightDetails || null,
          departureDate: departureDate || null,
          returnDate: returnDate || null,
          isRoundTrip: isRoundTrip || 0,
          sellingPrice,
          costPrice: 0, // Will be added by accountant
          paidAmount: paidAmount || 0,
          remainingAmount,
          status: 'confirmed',
          notes: notes || null,
          createdBy: req.user?.id,
        })
        .returning();

      // Create receipt
      const receiptNumber = await createReceipt({
        sourceType: 'b2b_flight',
        sourceId: booking.id,
        companyId: finalCompanyId,
        customerName,
        customerPhone: customerPhone || null,
        amount: sellingPrice,
        bookingDetails: {
          flightDetails: flightDetails ? JSON.parse(flightDetails) : null,
          departureDate,
          returnDate,
          isRoundTrip,
        },
        createdBy: req.user?.id,
      });

      // Update booking with receipt number
      await db
        .update(b2bFlightBookings)
        .set({ receiptNumber })
        .where(eq(b2bFlightBookings.id, booking.id));

      res.status(201).json({
        success: true,
        data: {
          ...booking,
          receiptNumber,
        },
        message: 'تم الحجز بنجاح',
      });
    } catch (error: any) {
      console.error('Create B2B flight booking error:', error);
      res.status(500).json({ error: error.message || 'فشل إنشاء الحجز' });
    }
  }
);

// Get B2B Flight Bookings
router.get(
  '/flight/bookings',
  authenticate,
  authorize('bookings', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { companyId } = req.query;

      let query = db
        .select({
          booking: b2bFlightBookings,
          company: companies,
        })
        .from(b2bFlightBookings)
        .leftJoin(companies, eq(b2bFlightBookings.companyId, companies.id));

      if (companyId) {
        query = query.where(
          and(eq(b2bFlightBookings.companyId, parseInt(companyId as string)))
        ) as any;
      }

      const results = await (query as any).orderBy(desc(b2bFlightBookings.createdAt)).all();

      const bookings = results.map((item: any) => ({
        ...item.booking,
        company: item.company,
        flightDetails: item.booking.flightDetails ? JSON.parse(item.booking.flightDetails) : null,
      }));

      res.json({
        success: true,
        data: bookings,
      });
    } catch (error: any) {
      console.error('Get B2B flight bookings error:', error);
      res.status(500).json({ error: 'فشل جلب الحجوزات' });
    }
  }
);

// ==========================================
// B2B ROOM BOOKINGS
// ==========================================

// Create B2B Room Booking
router.post(
  '/room/bookings',
  authenticate,
  authorize('bookings', 'create'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const {
        companyId,
        companyName,
        customerName,
        customerPhone,
        bookingType,
        hotelName,
        roomType,
        boardType,
        travelDate,
        nights,
        adults,
        children,
        sellingPrice,
        paidAmount,
        notes,
      } = req.body;

      // Validation
      if (!customerName) {
        res.status(400).json({ error: 'اسم العميل مطلوب' });
        return;
      }

      if (!sellingPrice || sellingPrice <= 0) {
        res.status(400).json({ error: 'سعر البيع مطلوب' });
        return;
      }

      // Get or create company
      const finalCompanyId = await getOrCreateCompany(companyId, companyName);

      // Calculate amounts
      const remainingAmount = sellingPrice - (paidAmount || 0);

      // Create B2B Room Booking
      const [booking] = await db
        .insert(b2bRoomBookings)
        .values({
          companyId: finalCompanyId,
          customerName,
          customerPhone: customerPhone || null,
          bookingType,
          hotelName: hotelName || null,
          roomType: roomType || null,
          boardType: boardType || null,
          travelDate: travelDate || null,
          nights: nights || 1,
          adults: adults || 0,
          children: children || 0,
          sellingPrice,
          costPrice: 0, // Will be added by accountant
          paidAmount: paidAmount || 0,
          remainingAmount,
          status: 'confirmed',
          notes: notes || null,
          createdBy: req.user?.id,
        })
        .returning();

      // Create receipt
      const receiptNumber = await createReceipt({
        sourceType: 'b2b_room',
        sourceId: booking.id,
        companyId: finalCompanyId,
        customerName,
        customerPhone: customerPhone || null,
        amount: sellingPrice,
        bookingDetails: {
          bookingType,
          hotelName,
          roomType,
          boardType,
          travelDate,
          nights,
          adults,
          children,
        },
        createdBy: req.user?.id,
      });

      // Update booking with receipt number
      await db
        .update(b2bRoomBookings)
        .set({ receiptNumber })
        .where(eq(b2bRoomBookings.id, booking.id));

      res.status(201).json({
        success: true,
        data: {
          ...booking,
          receiptNumber,
        },
        message: 'تم الحجز بنجاح',
      });
    } catch (error: any) {
      console.error('Create B2B room booking error:', error);
      res.status(500).json({ error: error.message || 'فشل إنشاء الحجز' });
    }
  }
);

// Get B2B Room Bookings
router.get(
  '/room/bookings',
  authenticate,
  authorize('bookings', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { companyId, bookingType } = req.query;

      let query = db
        .select({
          booking: b2bRoomBookings,
          company: companies,
        })
        .from(b2bRoomBookings)
        .leftJoin(companies, eq(b2bRoomBookings.companyId, companies.id));

      const conditions = [];
      if (companyId) {
        conditions.push(eq(b2bRoomBookings.companyId, parseInt(companyId as string)));
      }
      if (bookingType) {
        conditions.push(eq(b2bRoomBookings.bookingType, bookingType as string));
      }

      if (conditions.length > 0) {
        query = query.where(and(...conditions)) as any;
      }

      const results = await (query as any).orderBy(desc(b2bRoomBookings.createdAt)).all();

      const bookings = results.map((item: any) => ({
        ...item.booking,
        company: item.company,
      }));

      res.json({
        success: true,
        data: bookings,
      });
    } catch (error: any) {
      console.error('Get B2B room bookings error:', error);
      res.status(500).json({ error: 'فشل جلب الحجوزات' });
    }
  }
);

// Delete B2B Transport Booking (Admin Only)
router.delete(
  '/transport/bookings/:id',
  authenticate,
  authorize('buses', 'delete'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const bookingId = parseInt(id);

      // Get booking first
      const booking = await db
        .select()
        .from(b2bTransportBookings)
        .where(eq(b2bTransportBookings.id, bookingId))
        .get();

      if (!booking) {
        res.status(404).json({ error: 'الحجز غير موجود' });
        return;
      }

      // Check if booking has receipt number
      if (booking.receiptNumber) {
        res.status(400).json({ 
          error: 'لا يمكن حذف الحجز لأنه يحتوي على رقم إيصال',
          receiptNumber: booking.receiptNumber
        });
        return;
      }

      console.log(`🗑️ Deleting B2B transport booking #${bookingId}`);

      // Delete seat reservations first
      // Parse seat numbers from booking
      let seatNumbers: string[] = [];
      if (booking.seatNumbers) {
        try {
          seatNumbers = typeof booking.seatNumbers === 'string' 
            ? JSON.parse(booking.seatNumbers) 
            : booking.seatNumbers;
        } catch (e) {
          console.warn('⚠️ Could not parse seatNumbers, trying single seatNumber');
          if (booking.seatNumber) {
            seatNumbers = [booking.seatNumber];
          }
        }
      } else if (booking.seatNumber) {
        seatNumbers = [booking.seatNumber];
      }

      console.log(`  📍 Seat numbers to delete:`, seatNumbers);

      // Delete seat reservations - delete by trip ID and seat numbers
      // Note: B2B bookings use customerId = 0 (not null) because customerId is NOT NULL in schema
      if (seatNumbers.length > 0 && booking.busTripId) {
        // Use inArray for multiple seats, or eq for single seat
        if (seatNumbers.length === 1) {
          await db
            .delete(busSeatReservations)
            .where(
              and(
                eq(busSeatReservations.busTripId, booking.busTripId),
                eq(busSeatReservations.seatNumber, seatNumbers[0]),
                eq(busSeatReservations.customerId, 0), // B2B bookings use customerId = 0
                eq(busSeatReservations.bookingType, 'agent_booking') // Additional check for B2B bookings
              )
            );
        } else {
          // For multiple seats, delete each one individually
          for (const seatNumber of seatNumbers) {
            await db
              .delete(busSeatReservations)
              .where(
                and(
                  eq(busSeatReservations.busTripId, booking.busTripId),
                  eq(busSeatReservations.seatNumber, seatNumber),
                  eq(busSeatReservations.customerId, 0), // B2B bookings use customerId = 0
                  eq(busSeatReservations.bookingType, 'agent_booking') // Additional check for B2B bookings
                )
              );
          }
        }
        console.log(`  ✅ Deleted ${seatNumbers.length} seat reservation(s)`);
      }

      // Delete accountant transfers related to this booking
      try {
        const { accountantTransfers } = await import('../db/schema/index.js');
        await db
          .delete(accountantTransfers)
          .where(
            and(
              eq(accountantTransfers.sourceType, 'b2b_transport'),
              eq(accountantTransfers.sourceId, bookingId)
            )
          );
        console.log(`  ✅ Deleted accountant transfers`);
      } catch (transferError: any) {
        console.warn(`  ⚠️ Could not delete transfers:`, transferError.message);
      }

      // Finally, delete the booking
      await db
        .delete(b2bTransportBookings)
        .where(eq(b2bTransportBookings.id, bookingId));

      console.log(`  ✅ B2B transport booking deleted`);

      res.json({
        success: true,
        message: 'تم حذف الحجز بنجاح',
      });
    } catch (error: any) {
      console.error('Delete B2B transport booking error:', error);
      res.status(500).json({ 
        error: 'فشل حذف الحجز',
        details: error.message 
      });
    }
  }
);

export default router;

