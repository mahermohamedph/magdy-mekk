import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { pilgrimageSuppliers, supplierTransactions } from '../db/schema/pilgrimage.js';
import { eq, desc, and, sql } from 'drizzle-orm';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

interface AuthRequest extends Request {
    user?: any;
}

/**
 * ============================================
 * PILGRIMAGE SUPPLIERS FINANCIAL API
 * APIs المالية لشركات الحج/العمرة/التأشيرات
 * ============================================
 */

// GET / - List all suppliers
router.get('/', authenticate, async (req: any, res: Response): Promise<void> => {
    try {
        const { type, isActive } = req.query;
        console.log('📦 Get suppliers request:', { type, isActive });
        
        let query = db.select().from(pilgrimageSuppliers);
        
        // Build conditions
        const conditions: any[] = [];
        
        if (type) {
            if (type === 'hajj') {
                conditions.push(
                    sql`(${pilgrimageSuppliers.type} = 'hajj' OR ${pilgrimageSuppliers.type} = 'both')`
                );
            } else if (type === 'umrah') {
                conditions.push(
                    sql`(${pilgrimageSuppliers.type} = 'umrah' OR ${pilgrimageSuppliers.type} = 'both')`
                );
            } else {
                conditions.push(eq(pilgrimageSuppliers.type, type as string));
            }
        }

        if (isActive !== undefined && isActive !== '') {
            conditions.push(eq(pilgrimageSuppliers.isActive, Number(isActive)));
        }

        const suppliers = await db.select()
            .from(pilgrimageSuppliers)
            .where(conditions.length > 0 ? and(...conditions) : undefined)
            .all();

        console.log(`✅ Found ${suppliers.length} suppliers`);
        res.json({ success: true, data: suppliers });
    } catch (error: any) {
        console.error('❌ Get suppliers error:', error.message, error.stack);
        res.status(500).json({ error: 'Failed to get suppliers', details: error.message });
    }
});

// POST / - Create supplier
router.post('/', authenticate, authorize('partners', 'create'), async (req: any, res: Response): Promise<void> => {
    try {
        const data = req.body;

        const newSupplier = await db.insert(pilgrimageSuppliers).values({
            name: data.name,
            nameEn: data.nameEn,
            type: data.type,
            phone: data.phone,
            email: data.email,
            address: data.address,
            licenseNumber: data.licenseNumber,
            notes: data.notes,
            createdAt: new Date().toISOString(),
        }).returning().get();

        res.status(201).json({ success: true, data: newSupplier });
    } catch (error) {
        console.error('Create supplier error:', error);
        res.status(500).json({ error: 'Failed to create supplier' });
    }
});

// GET /:id/statement - Get supplier statement
router.get('/:id/statement', authenticate, async (req: any, res: Response): Promise<void> => {
    try {
        const supplierId = Number(req.params.id);

        const supplier = await db.select().from(pilgrimageSuppliers).where(eq(pilgrimageSuppliers.id, supplierId)).get();
        if (!supplier) {
            res.status(404).json({ error: 'Supplier not found' });
            return;
        }

        const transactions = await db.select()
            .from(supplierTransactions)
            .where(eq(supplierTransactions.supplierId, supplierId))
            .orderBy(desc(supplierTransactions.transactionDate))
            .all();

        res.json({ success: true, data: { supplier, transactions } });
    } catch (error) {
        console.error('Get statement error:', error);
        res.status(500).json({ error: 'Failed to get statement' });
    }
});

// POST /:id/transactions - Create supplier transaction (payment/adjustment)
router.post('/:id/transactions', authenticate, authorize('bookings', 'create'), async (req: any, res: Response): Promise<void> => {
    try {
        const supplierId = Number(req.params.id);
        const data = req.body;

        const newTransaction = await db.insert(supplierTransactions).values({
            supplierId,
            transactionType: data.transactionType,
            transactionDate: data.transactionDate || new Date().toISOString(),
            referenceType: data.referenceType,
            referenceId: data.referenceId,
            debit: data.debit || 0,
            credit: data.credit || 0,
            description: data.description,
            notes: data.notes,
            createdBy: req.user?.id,
            createdAt: new Date().toISOString(),
        }).returning().get();

        // Update supplier balance
        await updateSupplierBalance(supplierId);

        res.status(201).json({ success: true, data: newTransaction });
    } catch (error) {
        console.error('Create transaction error:', error);
        res.status(500).json({ error: 'Failed to create transaction' });
    }
});

// Helper function to update supplier balance
async function updateSupplierBalance(supplierId: number) {
    const result = await db
        .select({
            totalDebit: sql<number>`sum(${supplierTransactions.debit})`,
            totalCredit: sql<number>`sum(${supplierTransactions.credit})`
        })
        .from(supplierTransactions)
        .where(eq(supplierTransactions.supplierId, supplierId))
        .get();

    const totalDebit = result?.totalDebit || 0;
    const totalCredit = result?.totalCredit || 0;
    const currentBalance = totalCredit - totalDebit; // Negative = we owe them

    await db.update(pilgrimageSuppliers)
        .set({
            totalDebit,
            totalCredit,
            currentBalance,
            updatedAt: new Date().toISOString()
        })
        .where(eq(pilgrimageSuppliers.id, supplierId));

    return { totalDebit, totalCredit, currentBalance };
}

export default router;
