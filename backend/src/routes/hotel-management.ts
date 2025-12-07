import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { hotelManagementCompanies, managedHotels } from '../db/schema/hotel-management.js';
import { eq, desc } from 'drizzle-orm';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Get all management companies with their hotels
router.get(
  '/companies',
  authenticate,
  authorize('hotels', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const companies = await db
        .select()
        .from(hotelManagementCompanies)
        .orderBy(desc(hotelManagementCompanies.createdAt))
        .all();

      // Fetch hotels for each company
      const companiesWithHotels = await Promise.all(
        companies.map(async (company) => {
          const hotels = await db
            .select()
            .from(managedHotels)
            .where(eq(managedHotels.managementCompanyId, company.id))
            .orderBy(desc(managedHotels.createdAt))
            .all();

          return {
            ...company,
            hotels,
          };
        })
      );

      res.json({
        success: true,
        data: companiesWithHotels,
      });
    } catch (error: any) {
      console.error('Get hotel management companies error:', error);
      res.status(500).json({ error: 'فشل جلب البيانات' });
    }
  }
);

// Create management company
router.post(
  '/companies',
  authenticate,
  authorize('hotels', 'create'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { name, type, contactPerson, phone, email, address, notes } = req.body;

      if (!name) {
        res.status(400).json({ error: 'اسم الشركة مطلوب' });
        return;
      }

      const [company] = await db
        .insert(hotelManagementCompanies)
        .values({
          name,
          type: type || 'management',
          contactPerson: contactPerson || null,
          phone: phone || null,
          email: email || null,
          address: address || null,
          notes: notes || null,
          isActive: 1,
          createdBy: req.user?.id,
        })
        .returning();

      res.status(201).json({
        success: true,
        data: company,
        message: 'تم إضافة الشركة بنجاح',
      });
    } catch (error: any) {
      console.error('Create hotel management company error:', error);
      res.status(500).json({ error: error.message || 'فشل إنشاء الشركة' });
    }
  }
);

// Update management company
router.put(
  '/companies/:id',
  authenticate,
  authorize('hotels', 'update'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const { name, type, contactPerson, phone, email, address, notes, isActive } = req.body;

      const [updated] = await db
        .update(hotelManagementCompanies)
        .set({
          name,
          type,
          contactPerson,
          phone,
          email,
          address,
          notes,
          isActive: isActive !== undefined ? isActive : 1,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(hotelManagementCompanies.id, parseInt(id)))
        .returning();

      res.json({
        success: true,
        data: updated,
        message: 'تم تحديث الشركة بنجاح',
      });
    } catch (error: any) {
      console.error('Update hotel management company error:', error);
      res.status(500).json({ error: 'فشل التحديث' });
    }
  }
);

// Delete management company
router.delete(
  '/companies/:id',
  authenticate,
  authorize('hotels', 'delete'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;

      await db
        .delete(hotelManagementCompanies)
        .where(eq(hotelManagementCompanies.id, parseInt(id)));

      res.json({
        success: true,
        message: 'تم حذف الشركة بنجاح',
      });
    } catch (error: any) {
      console.error('Delete hotel management company error:', error);
      res.status(500).json({ error: 'فشل الحذف' });
    }
  }
);

// Get hotels for a company
router.get(
  '/companies/:companyId/hotels',
  authenticate,
  authorize('hotels', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { companyId } = req.params;

      const hotels = await db
        .select()
        .from(managedHotels)
        .where(eq(managedHotels.managementCompanyId, parseInt(companyId)))
        .orderBy(desc(managedHotels.createdAt))
        .all();

      res.json({
        success: true,
        data: hotels,
      });
    } catch (error: any) {
      console.error('Get managed hotels error:', error);
      res.status(500).json({ error: 'فشل جلب الفنادق' });
    }
  }
);

// Create hotel for a company
router.post(
  '/companies/:companyId/hotels',
  authenticate,
  authorize('hotels', 'create'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { companyId } = req.params;
      const {
        name,
        city,
        country,
        stars,
        address,
        phone,
        email,
        website,
        roomCount,
        seaViewRooms,
        gardenViewRooms,
        buyPricePerNight,
        sellPricePerNight,
        notes,
      } = req.body;

      if (!name || !city) {
        res.status(400).json({ error: 'اسم الفندق والمدينة مطلوبان' });
        return;
      }

      const [hotel] = await db
        .insert(managedHotels)
        .values({
          managementCompanyId: parseInt(companyId),
          name,
          city,
          country: country || 'مصر',
          stars: stars || null,
          address: address || null,
          phone: phone || null,
          email: email || null,
          website: website || null,
          roomCount: roomCount ? parseInt(roomCount) : null,
          seaViewRooms: seaViewRooms || 0,
          gardenViewRooms: gardenViewRooms || 0,
          buyPricePerNight: buyPricePerNight ? parseInt(buyPricePerNight) : null,
          sellPricePerNight: sellPricePerNight ? parseInt(sellPricePerNight) : null,
          notes: notes || null,
          isActive: 1,
          createdBy: req.user?.id,
        })
        .returning();

      res.status(201).json({
        success: true,
        data: hotel,
        message: 'تم إضافة الفندق بنجاح',
      });
    } catch (error: any) {
      console.error('Create managed hotel error:', error);
      res.status(500).json({ error: error.message || 'فشل إنشاء الفندق' });
    }
  }
);

// Update hotel
router.put(
  '/hotels/:id',
  authenticate,
  authorize('hotels', 'update'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const {
        name,
        city,
        country,
        stars,
        address,
        phone,
        email,
        website,
        roomCount,
        seaViewRooms,
        gardenViewRooms,
        buyPricePerNight,
        sellPricePerNight,
        notes,
        isActive,
      } = req.body;

      const [updated] = await db
        .update(managedHotels)
        .set({
          name,
          city,
          country,
          stars,
          address,
          phone,
          email,
          website,
          roomCount: roomCount ? parseInt(roomCount) : null,
          seaViewRooms: seaViewRooms || 0,
          gardenViewRooms: gardenViewRooms || 0,
          buyPricePerNight: buyPricePerNight ? parseInt(buyPricePerNight) : null,
          sellPricePerNight: sellPricePerNight ? parseInt(sellPricePerNight) : null,
          notes,
          isActive: isActive !== undefined ? isActive : 1,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(managedHotels.id, parseInt(id)))
        .returning();

      res.json({
        success: true,
        data: updated,
        message: 'تم تحديث الفندق بنجاح',
      });
    } catch (error: any) {
      console.error('Update managed hotel error:', error);
      res.status(500).json({ error: 'فشل التحديث' });
    }
  }
);

// Delete hotel
router.delete(
  '/hotels/:id',
  authenticate,
  authorize('hotels', 'delete'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;

      await db.delete(managedHotels).where(eq(managedHotels.id, parseInt(id)));

      res.json({
        success: true,
        message: 'تم حذف الفندق بنجاح',
      });
    } catch (error: any) {
      console.error('Delete managed hotel error:', error);
      res.status(500).json({ error: 'فشل الحذف' });
    }
  }
);

export default router;

