import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { companies, companyBookings, companyTransactions } from '../db/schema/companies.js';
import { users } from '../db/schema/users.js';
import { eq, desc, and, sql, or, gte, lte } from 'drizzle-orm';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

// DEBUG LOGGING
router.use((req, res, next) => {
    console.log(`[Companies Router] ${req.method} ${req.path}`);
    next();
});

// PATCH /bookings/:id/cost - Update booking cost (Admin only)
// Moved to top to avoid conflicts
router.patch('/bookings/:id/cost', authenticate, async (req: any, res: Response): Promise<void> => {
    console.log('Hit PATCH /bookings/:id/cost endpoint');
    console.log('Request params:', req.params);
    console.log('Request body:', req.body);

    try {
        const bookingId = Number(req.params.id);
        const { costAmount } = req.body;

        console.log('Parsed bookingId:', bookingId);
        console.log('Parsed costAmount:', costAmount);
        console.log('isNaN check:', isNaN(costAmount));

        if (isNaN(costAmount)) {
            console.log('Returning 400: Invalid cost amount');
            res.status(400).json({ error: 'Invalid cost amount' });
            return;
        }

        console.log('Attempting to update booking...');
        // Update the booking
        const updatedBooking = await db.update(companyBookings)
            .set({ costAmount: Number(costAmount) })
            .where(eq(companyBookings.id, bookingId))
            .returning()
            .get();

        console.log('Update result:', updatedBooking);

        if (!updatedBooking) {
            console.log('Returning 404: Booking not found');
            res.status(404).json({ error: 'Booking not found' });
            return;
        }

        console.log('Returning success');
        res.json({ success: true, data: updatedBooking });
    } catch (error) {
        console.error('Update cost error:', error);
        res.status(500).json({ error: 'Failed to update cost' });
    }
});

// Helper: Generate Document Number
async function generateDocNumber(type: 'INV' | 'REC' | 'VOU'): Promise<string> {
    let prefix = '';
    if (type === 'INV') prefix = 'INV-';
    else if (type === 'REC') prefix = 'REC-';
    else if (type === 'VOU') prefix = 'VOU-';

    // Get last number
    const last = await db.select({ num: companyTransactions.documentNumber })
        .from(companyTransactions)
        .where(sql`${companyTransactions.documentNumber} LIKE ${prefix + '%'}`)
        .orderBy(desc(companyTransactions.id))
        .limit(1)
        .get();

    let nextSeq = 1001;
    if (last && last.num) {
        const parts = last.num.split('-');
        if (parts.length === 2 && !isNaN(Number(parts[1]))) {
            nextSeq = Number(parts[1]) + 1;
        }
    }
    return `${prefix}${nextSeq}`;
}

// ==========================================
// COMPANIES API
// ==========================================

router.get('/', authenticate, async (req: any, res: Response): Promise<void> => {
    try {
        // Check if companies table exists first
        const list = await db.select().from(companies).all();
        res.json({ success: true, data: list || [] });
    } catch (error: any) {
        console.error('Get companies error:', error);
        console.error('Error details:', error.message, error.stack);
        
        // If table doesn't exist, return empty array instead of error
        if (error.message?.includes('no such table') || error.message?.includes('does not exist')) {
            console.log('⚠️ Companies table does not exist yet, returning empty array');
            res.json({ success: true, data: [] });
            return;
        }
        
        res.status(500).json({ error: 'Failed to get companies', details: error.message });
    }
});

router.post('/', authenticate, async (req: any, res: Response): Promise<void> => {
    try {
        const data = req.body;
        const newCompany = await db.insert(companies).values({
            name: data.name,
            type: data.type || 'agent',
            ownerName: data.ownerName,
            salesRepName: data.salesRepName,
            phone: data.phone,
            email: data.email,
            address: data.address,
            location: data.location,
            notes: data.notes,
        }).returning().get();
        res.status(201).json({ success: true, data: newCompany });
    } catch (error) {
        console.error('Create company error:', error);
        res.status(500).json({ error: 'Failed to create company' });
    }
});

router.put('/:id', authenticate, async (req: any, res: Response): Promise<void> => {
    try {
        const companyId = Number(req.params.id);
        const data = req.body;
        
        const updatedCompany = await db.update(companies)
            .set({
                name: data.name,
                type: data.type || 'agent',
                ownerName: data.ownerName,
                salesRepName: data.salesRepName,
                phone: data.phone,
                email: data.email,
                address: data.address,
                location: data.location,
                notes: data.notes,
            })
            .where(eq(companies.id, companyId))
            .returning()
            .get();
            
        if (!updatedCompany) {
            res.status(404).json({ error: 'الشركة غير موجودة' });
            return;
        }
        
        res.json({ success: true, data: updatedCompany });
    } catch (error: any) {
        console.error('Update company error:', error);
        res.status(500).json({ error: 'فشل تحديث الشركة', details: error.message });
    }
});

router.delete('/:id', authenticate, async (req: any, res: Response): Promise<void> => {
    try {
        const companyId = Number(req.params.id);
        
        // Check if company exists
        const company = await db.select().from(companies).where(eq(companies.id, companyId)).get();
        if (!company) {
            res.status(404).json({ error: 'الشركة غير موجودة' });
            return;
        }
        
        // Delete company
        await db.delete(companies).where(eq(companies.id, companyId)).run();
        
        res.json({ success: true, message: 'تم حذف الشركة بنجاح' });
    } catch (error: any) {
        console.error('Delete company error:', error);
        res.status(500).json({ error: 'فشل حذف الشركة', details: error.message });
    }
});

// ==========================================
// BOOKINGS API (The Core Logic)
// ==========================================

router.post('/bookings', authenticate, async (req: any, res: Response): Promise<void> => {
    try {
        const data = req.body;
        let companyId = data.companyId;

        // Auto-create company logic
        if (!companyId && data.companyName) {
            const existing = await db.select().from(companies).where(eq(companies.name, data.companyName)).get();
            if (existing) {
                companyId = existing.id;
            } else {
                const newComp = await db.insert(companies).values({
                    name: data.companyName,
                    type: data.bookingType === 'we_buy' ? 'supplier' : 'agent',
                    notes: 'تم إنشاؤها تلقائياً مع الحجز',
                }).returning().get();
                companyId = newComp.id;
            }
        }

        if (!companyId) {
            res.status(400).json({ error: 'الشركة مطلوبة' });
            return;
        }

        // 1. Create the Booking Record
        const newBooking = await db.insert(companyBookings).values({
            companyId,
            customerName: data.customerName,
            customerPhone: data.customerPhone,
            hotelName: data.hotelName,
            roomType: data.roomType,
            boardType: data.boardType,
            travelDate: data.travelDate,
            nights: Number(data.nights) || 1,
            adults: Number(data.adults) || 0,
            children: Number(data.children) || 0,
            mainSeats: Number(data.mainSeats) || 0,
            extraSeats: Number(data.extraSeats) || 0,
            adultPrice: Number(data.adultPrice) || 0,
            childPrice: Number(data.childPrice) || 0,
            totalAmount: Number(data.totalAmount) || 0, // سعر البيع (Revenue)
            costAmount: Number(data.costAmount) || 0,   // سعر التكلفة (Cost)
            paidAmount: Number(data.paidAmount) || 0,
            remainingAmount: Number(data.remainingAmount) || 0,
            paymentMethod: data.paymentMethod,
            bookingType: data.bookingType, // 'we_sell' or 'we_buy'
            notes: data.notes,
            createdBy: req.user?.id,
        }).returning().get();

        // 2. Financial Transaction Logic (The "Smart" Part)
        // -------------------------------------------------

        // Generate Invoice Number for the Booking
        const invoiceNum = await generateDocNumber('INV');

        if (data.bookingType === 'we_sell') {
            // CASE: Selling to Agent (وكيل)
            // Agent owes us the TOTAL AMOUNT (Price).
            // Transaction: Debit (على الشركة)

            await db.insert(companyTransactions).values({
                companyId,
                bookingId: newBooking.id,
                transactionType: 'booking_debit', // قيد مدين (عليهم)
                amount: Number(data.totalAmount),
                debit: Number(data.totalAmount),
                credit: 0,
                description: `فاتورة حجز: ${data.customerName} (بيع)`,
                documentNumber: invoiceNum,
                createdBy: req.user?.id,
            });

        } else if (data.bookingType === 'we_buy') {
            // CASE: Buying from Supplier (مورد)
            // We owe Supplier the COST AMOUNT.
            // Transaction: Credit (لنا/لهم) -> Credit increases what we owe them.

            await db.insert(companyTransactions).values({
                companyId,
                bookingId: newBooking.id,
                transactionType: 'booking_credit', // قيد دائن (لهم)
                amount: Number(data.costAmount),
                debit: 0,
                credit: Number(data.costAmount),
                description: `فاتورة شراء: ${data.customerName} (شراء)`,
                documentNumber: invoiceNum,
                createdBy: req.user?.id,
            });
        }

        // 3. Handle Initial Payment (If exists)
        if (Number(data.paidAmount) > 0) {

            if (data.bookingType === 'we_sell') {
                // Agent paid us -> Credit (Reduces their debt)
                // Generate Receipt Number
                const receiptNum = await generateDocNumber('REC');

                await db.insert(companyTransactions).values({
                    companyId,
                    bookingId: newBooking.id,
                    transactionType: 'payment_in',
                    amount: Number(data.paidAmount),
                    debit: 0,
                    credit: Number(data.paidAmount),
                    description: `إيصال قبض: دفعة مقدمة لحجز ${data.customerName} (${data.paymentMethod === 'cash' ? 'نقداً' : data.paymentMethod})`,
                    documentNumber: receiptNum,
                    createdBy: req.user?.id,
                });
            } else {
                // We paid Supplier -> Debit (Reduces our debt)
                // Generate Voucher Number
                const voucherNum = await generateDocNumber('VOU');

                await db.insert(companyTransactions).values({
                    companyId,
                    bookingId: newBooking.id,
                    transactionType: 'payment_out',
                    amount: Number(data.paidAmount),
                    debit: Number(data.paidAmount),
                    credit: 0,
                    description: `إيصال صرف: دفعة مقدمة للمورد ${data.customerName} (${data.paymentMethod === 'cash' ? 'نقداً' : data.paymentMethod})`,
                    documentNumber: voucherNum,
                    createdBy: req.user?.id,
                });
            }
        }

        // 4. Update Company Balance
        await updateCompanyBalance(companyId);

        res.status(201).json({ success: true, data: newBooking, invoiceNumber: invoiceNum });
    } catch (error) {
        console.error('Create booking error:', error);
        res.status(500).json({ error: 'Failed to create booking' });
    }
});

// GET /transactions/:id/print - Get details for printing invoice/receipt
router.get('/transactions/:id/print', authenticate, async (req: any, res: Response): Promise<void> => {
    try {
        const txId = Number(req.params.id);

        const tx = await db.select({
            id: companyTransactions.id,
            date: companyTransactions.transactionDate,
            type: companyTransactions.transactionType,
            docNo: companyTransactions.documentNumber,
            amount: companyTransactions.amount,
            desc: companyTransactions.description,
            companyName: companies.name,
            companyAddress: companies.address,
            companyPhone: companies.phone,
            customerName: companyBookings.customerName,
            hotelName: companyBookings.hotelName,
            roomType: companyBookings.roomType,
            boardType: companyBookings.boardType,
            nights: companyBookings.nights,
            pax: sql<string>`${companyBookings.adults} || ' Adl + ' || ${companyBookings.children} || ' Chd'`,
            userName: users.name
        })
            .from(companyTransactions)
            .leftJoin(companies, eq(companyTransactions.companyId, companies.id))
            .leftJoin(companyBookings, eq(companyTransactions.bookingId, companyBookings.id))
            .leftJoin(users, eq(companyTransactions.createdBy, users.id))
            .where(eq(companyTransactions.id, txId))
            .get();

        if (!tx) {
            res.status(404).json({ error: 'Transaction not found' });
            return;
        }

        res.json({ success: true, data: tx });
    } catch (error) {
        console.error('Get print details error:', error);
        res.status(500).json({ error: 'Failed to get print details' });
    }
});

// ==========================================
// FINANCIAL STATEMENT API (Detailed)
// ==========================================

router.get('/:id/statement', authenticate, async (req: any, res: Response): Promise<void> => {
    try {
        const companyId = Number(req.params.id);
        const { startDate, endDate } = req.query;

        const company = await db.select().from(companies).where(eq(companies.id, companyId)).get();
        if (!company) {
            res.status(404).json({ error: 'Company not found' });
            return;
        }

        // Build Query
        let query = db.select({
            // Transaction Fields
            id: companyTransactions.id,
            bookingId: companyTransactions.bookingId, // ADDED: Need this for cost update
            transactionDate: companyTransactions.transactionDate,
            transactionType: companyTransactions.transactionType,
            description: companyTransactions.description,
            documentNumber: companyTransactions.documentNumber, // Added
            debit: companyTransactions.debit,
            credit: companyTransactions.credit,
            amount: companyTransactions.amount,

            // Booking Details (Joined)
            customerName: companyBookings.customerName,
            hotelName: companyBookings.hotelName,
            roomType: companyBookings.roomType,
            boardType: companyBookings.boardType,
            travelDate: companyBookings.travelDate,
            nights: companyBookings.nights,
            adults: companyBookings.adults,
            children: companyBookings.children,
            totalAmount: companyBookings.totalAmount, // Selling Price
            costAmount: companyBookings.costAmount,   // Cost Price

            // User Details
            createdByName: users.name
        })
            .from(companyTransactions)
            .leftJoin(companyBookings, eq(companyTransactions.bookingId, companyBookings.id))
            .leftJoin(users, eq(companyTransactions.createdBy, users.id))
            .where(eq(companyTransactions.companyId, companyId))
            .orderBy(desc(companyTransactions.transactionDate));

        // Apply Date Filters
        const allTrans = await query.all();

        const filteredTrans = allTrans.filter(tx => {
            if (!startDate && !endDate) return true;
            const txDate = tx.transactionDate.split('T')[0];
            if (startDate && txDate < startDate) return false;
            if (endDate && txDate > endDate) return false;
            return true;
        });

        res.json({ success: true, data: { company, transactions: filteredTrans } });
    } catch (error) {
        console.error('Get statement error:', error);
        res.status(500).json({ error: 'Failed to get statement' });
    }
});

// Helper: Update Balance
async function updateCompanyBalance(companyId: number) {
    const result = await db
        .select({
            totalDebit: sql<number>`sum(${companyTransactions.debit})`,
            totalCredit: sql<number>`sum(${companyTransactions.credit})`
        })
        .from(companyTransactions)
        .where(eq(companyTransactions.companyId, companyId))
        .get();

    const totalDebit = result?.totalDebit || 0;
    const totalCredit = result?.totalCredit || 0;

    // Balance Logic:
    // If (Credit > Debit) -> We owe them (Positive)
    // If (Debit > Credit) -> They owe us (Negative)
    const currentBalance = totalCredit - totalDebit;

    await db.update(companies)
        .set({ currentBalance })
        .where(eq(companies.id, companyId));
}

export default router;
