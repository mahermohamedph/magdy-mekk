import { Router, Request, Response } from 'express';
import { db, sqlite } from '../db/index.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { eq, and, gte, lte, like, desc, or } from 'drizzle-orm';
import { logSystemOperation } from '../services/audit-logger.js';

const router = Router();

interface AuthRequest extends Request {
  user?: any;
}

// Create internal trips table if not exists and migrate existing data
const ensureTable = () => {
  try {
    // Check if table exists
    const tableInfo = sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='internal_trips'").get() as any;
    
    if (!tableInfo) {
      // Create new table with all columns
      sqlite.exec(`
        CREATE TABLE internal_trips (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          city TEXT NOT NULL DEFAULT 'sharm_el_sheikh',
          trip_type TEXT NOT NULL,
          trip_name TEXT,
          customer_name TEXT NOT NULL,
          customer_phone TEXT NOT NULL,
          customer_id INTEGER,
          company_id INTEGER,
          company_name TEXT,
          is_partnership INTEGER NOT NULL DEFAULT 0,
          trip_date TEXT NOT NULL,
          participants INTEGER NOT NULL DEFAULT 1,
          price_per_person REAL NOT NULL DEFAULT 0,
          total_amount REAL NOT NULL DEFAULT 0,
          paid_amount REAL NOT NULL DEFAULT 0,
          remaining_amount REAL NOT NULL DEFAULT 0,
          payment_method_id INTEGER,
          status TEXT NOT NULL DEFAULT 'pending',
          notes TEXT,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          created_by INTEGER NOT NULL,
          updated_at TEXT
        );

        CREATE INDEX IF NOT EXISTS idx_internal_trips_date ON internal_trips(trip_date);
        CREATE INDEX IF NOT EXISTS idx_internal_trips_type ON internal_trips(trip_type);
        CREATE INDEX IF NOT EXISTS idx_internal_trips_city ON internal_trips(city);
        CREATE INDEX IF NOT EXISTS idx_internal_trips_partnership ON internal_trips(is_partnership);
      `);
      console.log('✅ Created internal_trips table with city support');
    } else {
      // Table exists - check if city column exists
      const columns = sqlite.prepare("PRAGMA table_info(internal_trips)").all() as any[];
      const hasCity = columns.some(col => col.name === 'city');
      const hasTripName = columns.some(col => col.name === 'trip_name');
      
      if (!hasCity) {
        sqlite.exec(`ALTER TABLE internal_trips ADD COLUMN city TEXT NOT NULL DEFAULT 'sharm_el_sheikh'`);
        sqlite.exec(`CREATE INDEX IF NOT EXISTS idx_internal_trips_city ON internal_trips(city)`);
        console.log('✅ Added city column to internal_trips table');
      }
      
      if (!hasTripName) {
        sqlite.exec(`ALTER TABLE internal_trips ADD COLUMN trip_name TEXT`);
        console.log('✅ Added trip_name column to internal_trips table');
      }
    }
  } catch (error: any) {
    console.error('Error ensuring internal_trips table:', error.message);
  }
};

// Ensure table exists on startup
ensureTable();

/**
 * GET /internal-trips - List all internal trips
 */
router.get('/', authenticate, authorize('bookings', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { search, tripType, city, isPartnership, fromDate, toDate } = req.query;

    let query = 'SELECT * FROM internal_trips WHERE 1=1';
    const params: any[] = [];

    if (search) {
      query += ' AND (customer_name LIKE ? OR customer_phone LIKE ? OR trip_name LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (city) {
      query += ' AND city = ?';
      params.push(city);
    }
    if (tripType) {
      query += ' AND trip_type = ?';
      params.push(tripType);
    }
    if (isPartnership !== undefined) {
      query += ' AND is_partnership = ?';
      params.push(isPartnership === 'true' ? 1 : 0);
    }
    if (fromDate) {
      query += ' AND trip_date >= ?';
      params.push(fromDate);
    }
    if (toDate) {
      query += ' AND trip_date <= ?';
      params.push(toDate);
    }

    query += ' ORDER BY trip_date DESC, created_at DESC';

    const stmt = sqlite.prepare(query);
    const trips = stmt.all(...params) as any[];

    // Transform to camelCase
    const transformedTrips = trips.map((trip: any) => ({
      id: trip.id,
      city: trip.city,
      tripType: trip.trip_type,
      tripName: trip.trip_name,
      customerName: trip.customer_name,
      customerPhone: trip.customer_phone,
      customerId: trip.customer_id,
      companyId: trip.company_id,
      companyName: trip.company_name,
      isPartnership: trip.is_partnership === 1,
      tripDate: trip.trip_date,
      participants: trip.participants,
      pricePerPerson: trip.price_per_person,
      totalAmount: trip.total_amount,
      paidAmount: trip.paid_amount,
      remainingAmount: trip.remaining_amount,
      paymentMethodId: trip.payment_method_id,
      status: trip.status,
      notes: trip.notes,
      createdAt: trip.created_at,
      createdBy: trip.created_by,
    }));

    res.json({ success: true, data: transformedTrips });
  } catch (error: any) {
    console.error('Get internal trips error:', error);
    res.status(500).json({ error: 'فشل جلب الرحلات الداخلية', details: error.message });
  }
});

/**
 * POST /internal-trips - Create new internal trip
 */
router.post('/', authenticate, authorize('bookings', 'create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      city,
      tripType,
      tripName,
      customerName,
      customerPhone,
      customerId,
      companyId,
      companyName,
      isPartnership,
      tripDate,
      participants,
      pricePerPerson,
      totalAmount,
      paidAmount,
      remainingAmount,
      paymentMethodId,
      status,
      notes,
    } = req.body;

    if (!city) {
      res.status(400).json({ error: 'المدينة مطلوبة' });
      return;
    }

    const stmt = sqlite.prepare(`
      INSERT INTO internal_trips (
        city, trip_type, trip_name, customer_name, customer_phone, customer_id,
        company_id, company_name, is_partnership,
        trip_date, participants, price_per_person,
        total_amount, paid_amount, remaining_amount,
        payment_method_id, status, notes, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      city, tripType, tripName || null, customerName, customerPhone, customerId || null,
      companyId || null, companyName || null, isPartnership ? 1 : 0,
      tripDate, participants, pricePerPerson,
      totalAmount, paidAmount, remainingAmount,
      paymentMethodId || null, status || 'pending', notes || null, req.user!.id,
    );

    // Log audit
    logSystemOperation({
      action: 'create',
      entityType: 'internal_trip',
      entityId: result.lastInsertRowid as number,
      description: `تم إنشاء رحلة داخلية: ${city} - ${tripType} - ${customerName}`,
      newValues: req.body,
      userId: req.user!.id,
      userName: req.user!.name || `User-${req.user!.id}`,
      userRole: req.user!.role,
      method: req.method,
      endpoint: req.path,
    });

    res.status(201).json({
      success: true,
      data: { id: result.lastInsertRowid },
      message: 'تم إنشاء الرحلة بنجاح',
    });
  } catch (error: any) {
    console.error('Create internal trip error:', error);
    res.status(500).json({ error: 'فشل إنشاء الرحلة', details: error.message });
  }
});

/**
 * PUT /internal-trips/:id - Update internal trip
 */
router.put('/:id', authenticate, authorize('bookings', 'update'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const tripId = Number(req.params.id);
    const {
      city,
      tripType,
      tripName,
      customerName,
      customerPhone,
      customerId,
      companyId,
      companyName,
      isPartnership,
      tripDate,
      participants,
      pricePerPerson,
      totalAmount,
      paidAmount,
      remainingAmount,
      paymentMethodId,
      status,
      notes,
    } = req.body;

    // Get old values for audit
    const getStmt = sqlite.prepare('SELECT * FROM internal_trips WHERE id = ?');
    const oldTrip = getStmt.get(tripId) as any;
    if (!oldTrip) {
      res.status(404).json({ error: 'الرحلة غير موجودة' });
      return;
    }

    const updateStmt = sqlite.prepare(`
      UPDATE internal_trips SET
        city = ?, trip_type = ?, trip_name = ?, customer_name = ?, customer_phone = ?, customer_id = ?,
        company_id = ?, company_name = ?, is_partnership = ?,
        trip_date = ?, participants = ?, price_per_person = ?,
        total_amount = ?, paid_amount = ?, remaining_amount = ?,
        payment_method_id = ?, status = ?, notes = ?, updated_at = ?
      WHERE id = ?
    `);
    updateStmt.run(
      city || oldTrip.city, tripType, tripName || null, customerName, customerPhone, customerId || null,
      companyId || null, companyName || null, isPartnership ? 1 : 0,
      tripDate, participants, pricePerPerson,
      totalAmount, paidAmount, remainingAmount,
      paymentMethodId || null, status, notes || null, new Date().toISOString(),
      tripId,
    );

    // Log audit
    logSystemOperation({
      action: 'update',
      entityType: 'internal_trip',
      entityId: tripId,
      description: `تم تحديث رحلة داخلية: ${city || oldTrip.city} - ${tripType} - ${customerName}`,
      oldValues: oldTrip,
      newValues: req.body,
      userId: req.user!.id,
      userName: req.user!.name || `User-${req.user!.id}`,
      userRole: req.user!.role,
      method: req.method,
      endpoint: req.path,
    });

    res.json({ success: true, message: 'تم تحديث الرحلة بنجاح' });
  } catch (error: any) {
    console.error('Update internal trip error:', error);
    res.status(500).json({ error: 'فشل تحديث الرحلة', details: error.message });
  }
});

/**
 * DELETE /internal-trips/:id - Delete internal trip
 */
router.delete('/:id', authenticate, authorize('bookings', 'delete'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const tripId = Number(req.params.id);

    // Get old values for audit
    const getStmt = sqlite.prepare('SELECT * FROM internal_trips WHERE id = ?');
    const oldTrip = getStmt.get(tripId) as any;
    if (!oldTrip) {
      res.status(404).json({ error: 'الرحلة غير موجودة' });
      return;
    }

    const deleteStmt = sqlite.prepare('DELETE FROM internal_trips WHERE id = ?');
    deleteStmt.run(tripId);

    // Log audit
    logSystemOperation({
      action: 'delete',
      entityType: 'internal_trip',
      entityId: tripId,
      description: `تم حذف رحلة داخلية: ${oldTrip.trip_type} - ${oldTrip.customer_name}`,
      oldValues: oldTrip,
      userId: req.user!.id,
      userName: req.user!.name || `User-${req.user!.id}`,
      userRole: req.user!.role,
      method: req.method,
      endpoint: req.path,
    });

    res.json({ success: true, message: 'تم حذف الرحلة بنجاح' });
  } catch (error: any) {
    console.error('Delete internal trip error:', error);
    res.status(500).json({ error: 'فشل حذف الرحلة', details: error.message });
  }
});

export default router;

