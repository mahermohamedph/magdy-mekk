import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { pilgrimageGroups, rooms, pilgrimBookings, pilgrimPayments, supplierTransactions } from '../db/schema/pilgrimage.js';
import { eq, desc, and, gte, lte, like } from 'drizzle-orm';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

interface AuthRequest extends Request {
    user?: any;
}

/**
 * ============================================
 * HAJJ & UMRAH MANAGEMENT API
 * APIs لإدارة الحج والعمرة
 * ============================================
 */

// ====================== GROUPS (المجموعات) ======================

// GET /groups - List all groups
router.get('/groups', authenticate, async (req: any, res: Response): Promise<void> => {
    try {
        const { type, status, from, to } = req.query;
        console.log('📦 Get pilgrimage groups request:', { type, status, from, to });
        
        const conditions: any[] = [];

        if (type && type !== '') {
            conditions.push(eq(pilgrimageGroups.type, type as string));
        }
        if (status && status !== '') {
            conditions.push(eq(pilgrimageGroups.status, status as string));
        }
        if (from && from !== '') {
            conditions.push(gte(pilgrimageGroups.departureDate, from as string));
        }
        if (to && to !== '') {
            conditions.push(lte(pilgrimageGroups.departureDate, to as string));
        }

        const groups = await db.select()
            .from(pilgrimageGroups)
            .where(conditions.length > 0 ? and(...conditions) : undefined)
            .orderBy(desc(pilgrimageGroups.createdAt))
            .all();

        console.log(`✅ Found ${groups.length} groups`);
        res.json({ success: true, data: groups });
    } catch (error: any) {
        console.error('❌ Get groups error:', error.message, error.stack);
        res.status(500).json({ error: 'Failed to get groups', details: error.message });
    }
});

// GET /groups/:id - Get single group with details
router.get('/groups/:id', authenticate, async (req: any, res: Response): Promise<void> => {
    try {
        const groupId = Number(req.params.id);

        const group = await db.select().from(pilgrimageGroups).where(eq(pilgrimageGroups.id, groupId)).get();
        if (!group) {
            res.status(404).json({ error: 'Group not found' });
            return;
        }

        const groupRooms = await db.select().from(rooms).where(eq(rooms.groupId, groupId)).all();
        const bookings = await db.select().from(pilgrimBookings).where(eq(pilgrimBookings.groupId, groupId)).all();

        res.json({ success: true, data: { group, rooms: groupRooms, bookings } });
    } catch (error) {
        console.error('Get group error:', error);
        res.status(500).json({ error: 'Failed to get group' });
    }
});

// POST /groups - Create new group
router.post('/groups', authenticate, authorize('bookings', 'create'), async (req: any, res: Response): Promise<void> => {
    try {
        const data = req.body;
        const groupCode = `${data.type === 'hajj' ? 'HJ' : 'UM'}${Date.now()}`;

        const newGroup = await db.insert(pilgrimageGroups).values({
            groupCode,
            groupName: data.groupName,
            type: data.type,
            tripType: data.tripType,
            departureDate: data.departureDate,
            returnDate: data.returnDate,
            durationDays: data.durationDays,
            totalCapacity: data.totalCapacity,
            remainingCapacity: data.totalCapacity,
            totalRooms: data.totalRooms,
            packagePrice: data.packagePrice,
            supplierCost: data.supplierCost,
            profitMargin: data.profitMargin,
            supplierId: data.supplierId,
            supplierName: data.supplierName,
            notes: data.notes,
            createdBy: req.user?.id,
            createdAt: new Date().toISOString(),
        }).returning().get();

        // Create rooms if specified
        if (data.rooms && Array.isArray(data.rooms)) {
            for (const room of data.rooms) {
                await db.insert(rooms).values({
                    groupId: newGroup.id,
                    roomNumber: room.roomNumber,
                    roomType: room.roomType,
                    bedsCount: room.bedsCount,
                    availableBeds: room.bedsCount,
                    floorNumber: room.floorNumber,
                    createdAt: new Date().toISOString(),
                });
            }
        }

        res.status(201).json({ success: true, data: newGroup, message: 'Group created successfully' });
    } catch (error) {
        console.error('Create group error:', error);
        res.status(500).json({ error: 'Failed to create group' });
    }
});

// PUT /groups/:id - Update group
router.put('/groups/:id', authenticate, authorize('bookings', 'update'), async (req: any, res: Response): Promise<void> => {
    try {
        const groupId = Number(req.params.id);
        const data = req.body;

        const updated = await db.update(pilgrimageGroups)
            .set({ ...data, updatedAt: new Date().toISOString() })
            .where(eq(pilgrimageGroups.id, groupId))
            .returning()
            .get();

        res.json({ success: true, data: updated });
    } catch (error) {
        console.error('Update group error:', error);
        res.status(500).json({ error: 'Failed to update group' });
    }
});

// ====================== BOOKINGS (الحجوزات) ======================

// GET /bookings - List all bookings
router.get('/bookings', authenticate, async (req: any, res: Response): Promise<void> => {
    try {
        const { type, status, groupId, search } = req.query;
        const conditions = [];

        if (type) conditions.push(eq(pilgrimBookings.type, type as string));
        if (status) conditions.push(eq(pilgrimBookings.status, status as string));
        if (groupId) conditions.push(eq(pilgrimBookings.groupId, Number(groupId)));
        if (search) conditions.push(like(pilgrimBookings.pilgrimName, `%${search}%`));

        const bookings = await db.select()
            .from(pilgrimBookings)
            .where(conditions.length > 0 ? and(...conditions) : undefined)
            .orderBy(desc(pilgrimBookings.createdAt))
            .all();

        res.json({ success: true, data: bookings });
    } catch (error) {
        console.error('Get bookings error:', error);
        res.status(500).json({ error: 'Failed to get bookings' });
    }
});

// POST /bookings - Create booking
router.post('/bookings', authenticate, authorize('bookings', 'create'), async (req: any, res: Response): Promise<void> => {
    try {
        const data = req.body;
        const bookingReference = `${data.type === 'hajj' ? 'HJ' : 'UM'}B${Date.now()}${Math.random().toString(36).substr(2, 4).toUpperCase()}`;

        // Check group capacity
        const group = await db.select().from(pilgrimageGroups).where(eq(pilgrimageGroups.id, data.groupId)).get();
        if (!group) {
            res.status(404).json({ error: 'Group not found' });
            return;
        }

        if ((group.bookedCount || 0) >= group.totalCapacity) {
            res.status(400).json({ error: 'Group is full' });
            return;
        }

        // Check room availability if room specified
        if (data.roomId) {
            const room = await db.select().from(rooms).where(eq(rooms.id, data.roomId)).get();
            if (!room || room.isFull) {
                res.status(400).json({ error: 'Room is full' });
                return;
            }
        }

        const newBooking = await db.insert(pilgrimBookings).values({
            bookingReference,
            bookingDate: new Date().toISOString().split('T')[0],
            type: data.type,
            groupId: data.groupId,
            roomId: data.roomId,
            pilgrimName: data.pilgrimName,
            gender: data.gender,
            age: data.age,
            dateOfBirth: data.dateOfBirth,
            nationality: data.nationality,
            passportNumber: data.passportNumber,
            passportExpiry: data.passportExpiry,
            nationalId: data.nationalId,
            phone: data.phone,
            alternativePhone: data.alternativePhone,
            email: data.email,
            address: data.address,
            city: data.city,
            emergencyContactName: data.emergencyContactName,
            emergencyContactPhone: data.emergencyContactPhone,
            bloodType: data.bloodType,
            medicalConditions: data.medicalConditions,
            packagePrice: data.packagePrice || group.packagePrice,
            paidAmount: data.paidAmount || 0,
            remainingAmount: (data.packagePrice || group.packagePrice || 0) - (data.paidAmount || 0),
            paymentStatus: (data.paidAmount || 0) >= (data.packagePrice || group.packagePrice || 0) ? 'paid' : (data.paidAmount || 0) > 0 ? 'partial' : 'unpaid',
            paymentMethodId: data.paymentMethodId,
            needsWheelchair: data.needsWheelchair || 0,
            specialRequests: data.specialRequests,
            createdBy: req.user?.id,
            createdAt: new Date().toISOString(),
        }).returning().get();

        // Update group booked count
        await db.update(pilgrimageGroups)
            .set({
                bookedCount: (group.bookedCount || 0) + 1,
                remainingCapacity: group.totalCapacity - ((group.bookedCount || 0) + 1),
            })
            .where(eq(pilgrimageGroups.id, data.groupId));

        // Update room occupancy if room specified
        if (data.roomId) {
            const room = await db.select().from(rooms).where(eq(rooms.id, data.roomId)).get();
            if (room) {
                const newOccupied = (room.occupiedBeds || 0) + 1;
                await db.update(rooms)
                    .set({
                        occupiedBeds: newOccupied,
                        availableBeds: room.bedsCount - newOccupied,
                        isFull: newOccupied >= room.bedsCount ? 1 : 0,
                    })
                    .where(eq(rooms.id, data.roomId));
            }
        }

        // Create supplier transaction if supplier specified
        if (group.supplierId && group.supplierCost) {
            await db.insert(supplierTransactions).values({
                supplierId: group.supplierId,
                transactionType: 'booking',
                transactionDate: new Date().toISOString(),
                referenceType: data.type === 'hajj' ? 'hajj_booking' : 'umrah_booking',
                referenceId: newBooking.id,
                credit: group.supplierCost, // We owe them
                debit: 0,
                description: `${data.type === 'hajj' ? 'حجز حج' : 'حجز عمرة'} - ${data.pilgrimName}`,
                createdBy: req.user?.id,
                createdAt: new Date().toISOString(),
            });
        }

        if (data.paidAmount > 0) {
            console.log(`🧾 Pilgrimage booking ${bookingReference} has upfront payment (${data.paidAmount} ج) pending accountant approval.`);
        }

        res.status(201).json({ success: true, data: newBooking, message: 'Booking created successfully' });
    } catch (error) {
        console.error('Create booking error:', error);
        res.status(500).json({ error: 'Failed to create booking' });
    }
});

// GET /rooms/:groupId - Get rooms for a group
router.get('/rooms/:groupId', authenticate, async (req: any, res: Response): Promise<void> => {
    try {
        const groupId = Number(req.params.groupId);
        const groupRooms = await db.select().from(rooms).where(eq(rooms.groupId, groupId)).all();

        // Get occupants for each room
        const roomsWithOccupants = await Promise.all(groupRooms.map(async (room) => {
            const occupants = await db.select()
                .from(pilgrimBookings)
                .where(eq(pilgrimBookings.roomId, room.id))
                .all();
            return { ...room, occupants };
        }));

        res.json({ success: true, data: roomsWithOccupants });
    } catch (error) {
        console.error('Get rooms error:', error);
        res.status(500).json({ error: 'Failed to get rooms' });
    }
});

export default router;
