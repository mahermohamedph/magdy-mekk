import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { busPartners, busPartnerTransactions } from '../db/schema/bus-financials.js';
import { busSeatReservations } from '../db/schema/bus-seats.js';
import { busTrips } from '../db/schema/buses.js';
import { customers } from '../db/schema/customers.js';
import { eq, desc, and, sql, or, gte, lte } from 'drizzle-orm';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

// ==========================================
// BUS PARTNERS API
// ==========================================

// GET /partners - List all bus partners
router.get('/partners', authenticate, async (req: any, res: Response): Promise<void> => {
    try {
        if (!req.user || !req.user.id) {
            res.status(401).json({ error: 'User not authenticated' });
            return;
        }

        const { type, isActive } = req.query;
        const conditions = [];

        if (type) conditions.push(eq(busPartners.type, type as string));
        if (isActive !== undefined) conditions.push(eq(busPartners.isActive, Number(isActive)));

        const partners = await db.select()
            .from(busPartners)
            .where(conditions.length > 0 ? and(...conditions) : undefined)
            .all();

        res.json({ success: true, data: partners });
    } catch (error: any) {
        console.error('Get bus partners error:', error);
        res.status(500).json({ 
            error: 'Failed to get bus partners',
            message: error.message || 'Unknown error'
        });
    }
});

// POST /partners - Create new partner
router.post('/partners', authenticate, authorize('buses', 'create'), async (req: any, res: Response): Promise<void> => {
    try {
        const data = req.body;

        const newPartner = await db.insert(busPartners).values({
            name: data.name,
            contactPerson: data.contactPerson,
            phone: data.phone,
            email: data.email,
            address: data.address,
            type: data.type || 'external',
            notes: data.notes,
        }).returning().get();

        res.status(201).json({ success: true, data: newPartner });
    } catch (error) {
        console.error('Create bus partner error:', error);
        res.status(500).json({ error: 'Failed to create bus partner' });
    }
});

// PUT /partners/:id - Update partner
router.put('/partners/:id', authenticate, authorize('buses', 'update'), async (req: any, res: Response): Promise<void> => {
    try {
        const partnerId = Number(req.params.id);
        const data = req.body;

        const updated = await db.update(busPartners)
            .set({
                name: data.name,
                contactPerson: data.contactPerson,
                phone: data.phone,
                email: data.email,
                address: data.address,
                type: data.type,
                notes: data.notes,
            })
            .where(eq(busPartners.id, partnerId))
            .returning()
            .get();

        if (!updated) {
            res.status(404).json({ error: 'Partner not found' });
            return;
        }

        res.json({ success: true, data: updated });
    } catch (error) {
        console.error('Update bus partner error:', error);
        res.status(500).json({ error: 'Failed to update bus partner' });
    }
});

// DELETE /partners/:id - Delete partner
router.delete('/partners/:id', authenticate, authorize('buses', 'delete'), async (req: any, res: Response): Promise<void> => {
    try {
        const partnerId = Number(req.params.id);

        // Check if partner has transactions
        const transactions = await db.select()
            .from(busPartnerTransactions)
            .where(eq(busPartnerTransactions.partnerId, partnerId))
            .limit(1)
            .get();

        if (transactions) {
            res.status(400).json({ error: 'Cannot delete partner with existing transactions' });
            return;
        }

        await db.delete(busPartners).where(eq(busPartners.id, partnerId));

        res.json({ success: true, message: 'Partner deleted successfully' });
    } catch (error) {
        console.error('Delete bus partner error:', error);
        res.status(500).json({ error: 'Failed to delete bus partner' });
    }
});

// GET /partners/:id/statement - Get partner statement with details
router.get('/partners/:id/statement', authenticate, async (req: any, res: Response): Promise<void> => {
    try {
        const partnerId = Number(req.params.id);
        const { startDate, endDate } = req.query;

        const partner = await db.select().from(busPartners).where(eq(busPartners.id, partnerId)).get();
        if (!partner) {
            res.status(404).json({ error: 'Partner not found' });
            return;
        }

        console.log(`Fetching statement for partner: ${partnerId}, Start: ${startDate}, End: ${endDate}`);

        // Build conditions
        const conditions = [eq(busPartnerTransactions.partnerId, partnerId)];

        if (startDate && typeof startDate === 'string') {
            conditions.push(gte(busPartnerTransactions.transactionDate, startDate));
        }
        if (endDate && typeof endDate === 'string') {
            const endDateTime = endDate.includes('T') ? endDate : `${endDate}T23:59:59`;
            conditions.push(lte(busPartnerTransactions.transactionDate, endDateTime));
        }

        console.log('Executing query with conditions count:', conditions.length);

        let whereClause;
        if (conditions.length === 1) {
            whereClause = conditions[0];
        } else {
            whereClause = and(...conditions);
        }

        // Fetch transactions with related details manually since we need conditional joins
        const transactions = await db.select()
            .from(busPartnerTransactions)
            .where(whereClause)
            .orderBy(desc(busPartnerTransactions.transactionDate))
            .all();

        // Enrich transactions with details
        const enrichedTransactions = await Promise.all(transactions.map(async (tx) => {
            let details: any = {};

            // If it's a booking transaction, fetch reservation details
            if (tx.referenceType === 'booking' && tx.referenceId) {
                const reservation = await db.select({
                    customerName: customers.name,
                    tripDate: busTrips.tripDate,
                    routeFrom: busTrips.routeFrom,
                    routeTo: busTrips.routeTo,
                    seatNumber: busSeatReservations.seatNumber
                })
                    .from(busSeatReservations)
                    .leftJoin(customers, eq(busSeatReservations.customerId, customers.id))
                    .leftJoin(busTrips, eq(busSeatReservations.busTripId, busTrips.id))
                    // We need to join with users table. Assuming 'users' table exists and has 'name'.
                    // If users table is not imported, we might need to skip or import it.
                    // For now, let's assume we can get createdBy from reservation and fetch user.
                    .where(eq(busSeatReservations.id, tx.referenceId))
                    .get();

                if (reservation) {
                    // Fetch user name separately if needed or if join is complex
                    let employeeName = 'System';
                    if (tx.createdBy) {
                        // This is a placeholder query, assuming a users table or similar mechanism
                        // You might need to adjust this based on your actual User schema
                        const user = await db.query.users.findFirst({
                            where: (users, { eq }) => eq(users.id, tx.createdBy as number),
                            columns: { name: true }
                        }).catch(() => null);
                        if (user) employeeName = user.name;
                    }

                    details = {
                        customerName: reservation.customerName,
                        employeeName: employeeName,
                        tripInfo: `${reservation.routeFrom} ➔ ${reservation.routeTo} (${reservation.tripDate})`,
                        seatNumber: reservation.seatNumber
                    };
                }
            } else if (tx.createdBy) {
                // For manual transactions, just get the employee
                const user = await db.query.users.findFirst({
                    where: (users, { eq }) => eq(users.id, tx.createdBy as number),
                    columns: { name: true }
                }).catch(() => null);
                details = { employeeName: user?.name || 'Admin' };
            }

            return { ...tx, ...details };
        }));

        res.json({ success: true, data: { partner, transactions: enrichedTransactions } });
    } catch (error) {
        console.error('Get statement error:', error);
        res.status(500).json({ error: 'Failed to get statement' });
    }
});

// POST /partners/:id/transactions - Create transaction (payment/adjustment)
router.post('/partners/:id/transactions', authenticate, authorize('buses', 'create'), async (req: any, res: Response): Promise<void> => {
    try {
        const partnerId = Number(req.params.id);
        const data = req.body;

        // Determine debit/credit based on transaction type
        let debit = 0;
        let credit = 0;

        // Logic:
        // payment_out (We pay them) -> Debit (reduces our liability)
        // payment_in (They pay us) -> Credit (reduces their liability)
        // booking_out (We book with them) -> Credit (increases our liability)
        // booking_in (They book with us) -> Debit (increases their liability)

        if (data.transactionType === 'payment_out') {
            debit = data.amount;
        } else if (data.transactionType === 'payment_in') {
            credit = data.amount;
        } else if (data.transactionType === 'booking_out') {
            credit = data.amount;
        } else if (data.transactionType === 'booking_in') {
            debit = data.amount;
        } else if (data.transactionType === 'adjustment') {
            // Manual adjustment
            debit = data.debit || 0;
            credit = data.credit || 0;
        }

        const newTransaction = await db.insert(busPartnerTransactions).values({
            partnerId,
            transactionType: data.transactionType,
            amount: data.amount,
            debit,
            credit,
            description: data.description,
            notes: data.notes,
            transactionDate: data.transactionDate || new Date().toISOString(),
            createdBy: req.user?.id,
        }).returning().get();

        // Update partner balance
        await updatePartnerBalance(partnerId);

        res.status(201).json({ success: true, data: newTransaction });
    } catch (error) {
        console.error('Create transaction error:', error);
        res.status(500).json({ error: 'Failed to create transaction' });
    }
});

// DELETE /partners/:id/transactions/:txId - Delete a transaction
router.delete('/partners/:id/transactions/:txId', authenticate, authorize('buses', 'delete'), async (req: any, res: Response): Promise<void> => {
    try {
        const partnerId = Number(req.params.id);
        const txId = Number(req.params.txId);

        // Check if transaction exists
        const transaction = await db.select().from(busPartnerTransactions).where(and(
            eq(busPartnerTransactions.id, txId),
            eq(busPartnerTransactions.partnerId, partnerId)
        )).get();

        if (!transaction) {
            res.status(404).json({ error: 'Transaction not found' });
            return;
        }

        // Delete transaction
        await db.delete(busPartnerTransactions).where(eq(busPartnerTransactions.id, txId));

        // Recalculate balance
        await updatePartnerBalance(partnerId);

        res.json({ success: true, message: 'Transaction deleted successfully' });
    } catch (error) {
        console.error('Delete transaction error:', error);
        res.status(500).json({ error: 'Failed to delete transaction' });
    }
});

// ==========================================
// REPORTS API
// ==========================================

// GET /reports/profit - Get profit report
router.get('/reports/profit', authenticate, async (req: any, res: Response): Promise<void> => {
    try {
        // Get all bookings with financial info
        const bookings = await db.select({
            id: busSeatReservations.id,
            seatNumber: busSeatReservations.seatNumber,
            price: busSeatReservations.pricePerSeat,
            cost: busSeatReservations.costPrice,
            bookingType: busSeatReservations.bookingType,
            tripDate: busTrips.tripDate,
            routeFrom: busTrips.routeFrom,
            routeTo: busTrips.routeTo,
            customerName: customers.name,
            partnerName: busPartners.name,
        })
            .from(busSeatReservations)
            .leftJoin(busTrips, eq(busSeatReservations.busTripId, busTrips.id))
            .leftJoin(customers, eq(busSeatReservations.customerId, customers.id))
            .leftJoin(busPartners, eq(busSeatReservations.partnerId, busPartners.id))
            .where(or(
                eq(busSeatReservations.bookingType, 'external_bus'),
                eq(busSeatReservations.bookingType, 'agent_booking')
            ))
            .orderBy(desc(busTrips.tripDate))
            .all();

        // Calculate totals
        let totalRevenue = 0;
        let totalCost = 0;
        let totalProfit = 0;

        bookings.forEach((b: any) => {
            totalRevenue += b.price || 0;
            totalCost += b.cost || 0;
        });
        totalProfit = totalRevenue - totalCost;

        res.json({
            success: true,
            data: {
                bookings,
                summary: {
                    totalRevenue,
                    totalCost,
                    totalProfit,
                    count: bookings.length
                }
            }
        });

    } catch (error) {
        console.error('Get profit report error:', error);
        res.status(500).json({ error: 'Failed to get profit report' });
    }
});

// Helper: Update Partner Balance
async function updatePartnerBalance(partnerId: number) {
    const result = await db
        .select({
            totalDebit: sql<number>`sum(${busPartnerTransactions.debit})`,
            totalCredit: sql<number>`sum(${busPartnerTransactions.credit})`
        })
        .from(busPartnerTransactions)
        .where(eq(busPartnerTransactions.partnerId, partnerId))
        .get();

    const totalDebit = result?.totalDebit || 0;
    const totalCredit = result?.totalCredit || 0;
    const currentBalance = totalCredit - totalDebit; // Positive = We owe them

    await db.update(busPartners)
        .set({
            totalDebit,
            totalCredit,
            currentBalance,
        })
        .where(eq(busPartners.id, partnerId));
}

export default router;
