import { Router, Request, Response } from 'express';
import { db, sqlite } from '../db/index.js';
import { eq, desc, and, gte, lte, like } from 'drizzle-orm';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';
import { sql } from 'drizzle-orm';

const router = Router();

// إنشاء جدول حجوزات الغرف للأفراد إذا لم يكن موجوداً
const initTable = async () => {
    try {
        await db.run(sql`
      CREATE TABLE IF NOT EXISTS individual_room_bookings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_name TEXT NOT NULL,
        customer_phone TEXT,
        customer_id INTEGER,
        hotel_name TEXT NOT NULL,
        hotel_city TEXT,
        room_type TEXT DEFAULT 'double',
        board_type TEXT DEFAULT 'BB',
        check_in_date TEXT NOT NULL,
        check_out_date TEXT NOT NULL,
        nights_count INTEGER DEFAULT 1,
        rooms_count INTEGER DEFAULT 1,
        adults_count INTEGER DEFAULT 2,
        children_count INTEGER DEFAULT 0,
        selling_price REAL DEFAULT 0,
        cost_price REAL DEFAULT 0,
        paid_amount REAL DEFAULT 0,
        status TEXT DEFAULT 'pending',
        notes TEXT,
        created_by INTEGER,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT
      )
    `);
        console.log('✅ Individual room bookings table created/verified');
    } catch (error: any) {
        console.error('Error creating individual_room_bookings table:', error.message);
    }
};

// تهيئة الجدول عند تحميل الملف
initTable();

/**
 * GET /api/individual-room-bookings
 * جلب جميع حجوزات الغرف للأفراد
 */
router.get('/', authenticate, authorize('hotels', 'view'), async (req: AuthRequest, res: Response) => {
    try {
        const { status, from, to, search } = req.query;

        let query = `SELECT * FROM individual_room_bookings WHERE 1=1`;
        const params: any[] = [];

        if (status && status !== 'all') {
            query += ` AND status = ?`;
            params.push(status);
        }

        if (from) {
            query += ` AND check_in_date >= ?`;
            params.push(from);
        }

        if (to) {
            query += ` AND check_out_date <= ?`;
            params.push(to);
        }

        if (search) {
            query += ` AND (customer_name LIKE ? OR hotel_name LIKE ? OR customer_phone LIKE ?)`;
            params.push(`%${search}%`, `%${search}%`, `%${search}%`);
        }

        query += ` ORDER BY created_at DESC`;

        const stmt = sqlite.prepare(query);
        const bookings = stmt.all(...params);

        // تحويل الأسماء من snake_case إلى camelCase
        const transformedBookings = bookings.map((booking: any) => ({
            id: booking.id,
            customerName: booking.customer_name,
            customerPhone: booking.customer_phone,
            customerId: booking.customer_id,
            hotelName: booking.hotel_name,
            hotelCity: booking.hotel_city,
            roomType: booking.room_type,
            boardType: booking.board_type,
            checkInDate: booking.check_in_date,
            checkOutDate: booking.check_out_date,
            nightsCount: booking.nights_count,
            roomsCount: booking.rooms_count,
            adultsCount: booking.adults_count,
            childrenCount: booking.children_count,
            sellingPrice: booking.selling_price,
            costPrice: booking.cost_price,
            paidAmount: booking.paid_amount,
            status: booking.status,
            notes: booking.notes,
            createdBy: booking.created_by,
            createdAt: booking.created_at,
            updatedAt: booking.updated_at,
        }));

        res.json({
            success: true,
            data: transformedBookings,
        });
    } catch (error: any) {
        console.error('Error fetching individual room bookings:', error);
        res.status(500).json({
            error: error.message || 'فشل في جلب حجوزات الغرف',
        });
    }
});

/**
 * GET /api/individual-room-bookings/:id
 * جلب حجز معين
 */
router.get('/:id', authenticate, authorize('hotels', 'view'), async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;

        const stmt = sqlite.prepare(`SELECT * FROM individual_room_bookings WHERE id = ?`);
        const booking: any = stmt.get(id);

        if (!booking) {
            res.status(404).json({ error: 'الحجز غير موجود' });
            return;
        }

        res.json({
            success: true,
            data: {
                id: booking.id,
                customerName: booking.customer_name,
                customerPhone: booking.customer_phone,
                customerId: booking.customer_id,
                hotelName: booking.hotel_name,
                hotelCity: booking.hotel_city,
                roomType: booking.room_type,
                boardType: booking.board_type,
                checkInDate: booking.check_in_date,
                checkOutDate: booking.check_out_date,
                nightsCount: booking.nights_count,
                roomsCount: booking.rooms_count,
                adultsCount: booking.adults_count,
                childrenCount: booking.children_count,
                sellingPrice: booking.selling_price,
                costPrice: booking.cost_price,
                paidAmount: booking.paid_amount,
                status: booking.status,
                notes: booking.notes,
                createdBy: booking.created_by,
                createdAt: booking.created_at,
                updatedAt: booking.updated_at,
            },
        });
    } catch (error: any) {
        console.error('Error fetching individual room booking:', error);
        res.status(500).json({
            error: error.message || 'فشل في جلب الحجز',
        });
    }
});

/**
 * POST /api/individual-room-bookings
 * إنشاء حجز جديد
 */
router.post('/', authenticate, authorize('hotels', 'create'), async (req: AuthRequest, res: Response) => {
    try {
        const {
            customerName,
            customerPhone,
            customerId,
            hotelName,
            hotelCity,
            roomType,
            boardType,
            checkInDate,
            checkOutDate,
            nightsCount,
            roomsCount,
            adultsCount,
            childrenCount,
            sellingPrice,
            costPrice,
            paidAmount,
            notes,
        } = req.body;

        if (!customerName || !hotelName || !checkInDate || !checkOutDate) {
            res.status(400).json({ error: 'يرجى ملء جميع الحقول المطلوبة' });
            return;
        }

        const stmt = sqlite.prepare(`
      INSERT INTO individual_room_bookings (
        customer_name, customer_phone, customer_id, hotel_name, hotel_city,
        room_type, board_type, check_in_date, check_out_date, nights_count,
        rooms_count, adults_count, children_count, selling_price, cost_price,
        paid_amount, status, notes, created_by, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, datetime('now'))
    `);

        const result = stmt.run(
            customerName,
            customerPhone || null,
            customerId || null,
            hotelName,
            hotelCity || null,
            roomType || 'double',
            boardType || 'BB',
            checkInDate,
            checkOutDate,
            nightsCount || 1,
            roomsCount || 1,
            adultsCount || 2,
            childrenCount || 0,
            sellingPrice || 0,
            costPrice || 0,
            paidAmount || 0,
            notes || null,
            req.user?.id || null
        );

        res.status(201).json({
            success: true,
            message: 'تم إنشاء الحجز بنجاح',
            data: { id: result.lastInsertRowid },
        });
    } catch (error: any) {
        console.error('Error creating individual room booking:', error);
        res.status(500).json({
            error: error.message || 'فشل في إنشاء الحجز',
        });
    }
});

/**
 * PATCH /api/individual-room-bookings/:id
 * تحديث حجز
 */
router.patch('/:id', authenticate, authorize('hotels', 'update'), async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const updates = req.body;

        // التحقق من وجود الحجز
        const checkStmt = sqlite.prepare(`SELECT id FROM individual_room_bookings WHERE id = ?`);
        const existing = checkStmt.get(id);

        if (!existing) {
            res.status(404).json({ error: 'الحجز غير موجود' });
            return;
        }

        // بناء استعلام التحديث
        const fields: string[] = [];
        const values: any[] = [];

        const fieldMap: Record<string, string> = {
            customerName: 'customer_name',
            customerPhone: 'customer_phone',
            customerId: 'customer_id',
            hotelName: 'hotel_name',
            hotelCity: 'hotel_city',
            roomType: 'room_type',
            boardType: 'board_type',
            checkInDate: 'check_in_date',
            checkOutDate: 'check_out_date',
            nightsCount: 'nights_count',
            roomsCount: 'rooms_count',
            adultsCount: 'adults_count',
            childrenCount: 'children_count',
            sellingPrice: 'selling_price',
            costPrice: 'cost_price',
            paidAmount: 'paid_amount',
            status: 'status',
            notes: 'notes',
        };

        for (const [key, dbField] of Object.entries(fieldMap)) {
            if (updates[key] !== undefined) {
                fields.push(`${dbField} = ?`);
                values.push(updates[key]);
            }
        }

        if (fields.length === 0) {
            res.status(400).json({ error: 'لا توجد بيانات للتحديث' });
            return;
        }

        fields.push(`updated_at = datetime('now')`);
        values.push(id);

        const updateStmt = sqlite.prepare(`
      UPDATE individual_room_bookings 
      SET ${fields.join(', ')}
      WHERE id = ?
    `);

        updateStmt.run(...values);

        res.json({
            success: true,
            message: 'تم تحديث الحجز بنجاح',
        });
    } catch (error: any) {
        console.error('Error updating individual room booking:', error);
        res.status(500).json({
            error: error.message || 'فشل في تحديث الحجز',
        });
    }
});

/**
 * DELETE /api/individual-room-bookings/:id
 * حذف حجز
 */
router.delete('/:id', authenticate, authorize('hotels', 'delete'), async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;

        const stmt = sqlite.prepare(`DELETE FROM individual_room_bookings WHERE id = ?`);
        const result = stmt.run(id);

        if (result.changes === 0) {
            res.status(404).json({ error: 'الحجز غير موجود' });
            return;
        }

        res.json({
            success: true,
            message: 'تم حذف الحجز بنجاح',
        });
    } catch (error: any) {
        console.error('Error deleting individual room booking:', error);
        res.status(500).json({
            error: error.message || 'فشل في حذف الحجز',
        });
    }
});

/**
 * PATCH /api/individual-room-bookings/:id/status
 * تحديث حالة الحجز
 */
router.patch('/:id/status', authenticate, authorize('hotels', 'update'), async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!status || !['pending', 'confirmed', 'cancelled'].includes(status)) {
            res.status(400).json({ error: 'حالة غير صالحة' });
            return;
        }

        const stmt = sqlite.prepare(`
      UPDATE individual_room_bookings 
      SET status = ?, updated_at = datetime('now')
      WHERE id = ?
    `);

        const result = stmt.run(status, id);

        if (result.changes === 0) {
            res.status(404).json({ error: 'الحجز غير موجود' });
            return;
        }

        res.json({
            success: true,
            message: 'تم تحديث حالة الحجز بنجاح',
        });
    } catch (error: any) {
        console.error('Error updating booking status:', error);
        res.status(500).json({
            error: error.message || 'فشل في تحديث الحالة',
        });
    }
});

/**
 * PATCH /api/individual-room-bookings/:id/payment
 * تسجيل دفعة
 */
router.patch('/:id/payment', authenticate, authorize('hotels', 'update'), async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const { amount } = req.body;

        if (!amount || amount <= 0) {
            res.status(400).json({ error: 'مبلغ غير صالح' });
            return;
        }

        // جلب المبلغ المدفوع الحالي
        const getStmt = sqlite.prepare(`SELECT paid_amount FROM individual_room_bookings WHERE id = ?`);
        const booking: any = getStmt.get(id);

        if (!booking) {
            res.status(404).json({ error: 'الحجز غير موجود' });
            return;
        }

        const newPaidAmount = (booking.paid_amount || 0) + amount;

        const updateStmt = sqlite.prepare(`
      UPDATE individual_room_bookings 
      SET paid_amount = ?, updated_at = datetime('now')
      WHERE id = ?
    `);

        updateStmt.run(newPaidAmount, id);

        res.json({
            success: true,
            message: 'تم تسجيل الدفعة بنجاح',
            data: { newPaidAmount },
        });
    } catch (error: any) {
        console.error('Error recording payment:', error);
        res.status(500).json({
            error: error.message || 'فشل في تسجيل الدفعة',
        });
    }
});

export default router;
