import { db } from './index.js';
import * as schema from './schema/index.js';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import dayjs from 'dayjs';
import { seedAllPermissions } from '../utils/permissions-seeder.js';


async function seed() {
  console.log('🌱 Seeding database...');

  try {
    const today = dayjs().format('YYYY-MM-DD HH:mm:ss');
    const tomorrow = dayjs().add(1, 'day').format('YYYY-MM-DD');
    const nextWeek = dayjs().add(7, 'days').format('YYYY-MM-DD');

    // 1. Create Roles
    console.log('Creating roles...');
    const rolesData = [
      { name: 'Admin', description: 'مدير النظام - صلاحيات كاملة' },
      { name: 'Manager', description: 'مدير - صلاحيات إدارية' },
      { name: 'Accountant', description: 'محاسب - إدارة المالية' },
      { name: 'Sales', description: 'موظف مبيعات' },
      { name: 'Operations', description: 'موظف عمليات' },
      { name: 'Partner', description: 'شريك' },
      { name: 'Sales_Manager', description: 'مدير المبيعات' },
      { name: 'B2B_Specialist', description: 'متخصص حجوزات الشركات' },
      { name: 'B2B_Manager', description: 'مدير حجوزات الشركات' },
    ];

    for (const role of rolesData) {
      await db.insert(schema.roles).values(role).onConflictDoNothing();
    }

    // Check roles were created
    const createdRoles = await db.select().from(schema.roles).all();
    console.log(`✅ Roles in DB: ${createdRoles.length}`);
    createdRoles.forEach(r => console.log(`  - ${r.name}`));

    // 2. Seed ALL Permissions (NEW COMPREHENSIVE SYSTEM)
    console.log('🚀 Seeding comprehensive permissions system...');
    await seedAllPermissions();
    console.log('✅ Permissions seeded successfully!');

    const adminRole = await db.select().from(schema.roles).where(eq(schema.roles.name, 'Admin')).get();
    const allPermissions = await db.select().from(schema.permissions).all();

    if (adminRole) {
      for (const perm of allPermissions) {
        await db.insert(schema.rolePermissions).values({
          roleId: adminRole.id,
          permissionId: perm.id,
        }).onConflictDoNothing();
      }
    }

    // 4. Create Admin User
    console.log('Creating admin user...');
    const passwordHash = await bcrypt.hash('12345678', 10);

    const adminUser = await db.insert(schema.users).values({
      code: 'U-001',
      name: 'مدير النظام',
      email: 'admin@example.com',
      phone: '01000000000',
      passwordHash,
      roleId: adminRole!.id,
      isActive: true,
    }).onConflictDoNothing().returning();

    // 5. Create Employee for Admin
    if (adminUser.length > 0) {
      await db.insert(schema.employees).values({
        code: 'EMP-001',
        userId: adminUser[0].id,
        department: 'الإدارة',
        hireDate: dayjs().format('YYYY-MM-DD'),
      }).onConflictDoNothing();
    }

    // 6. Create sample customers
    console.log('Creating sample customers...');
    const customers = [
      { customerCode: 'C-202501-0001', name: 'أحمد محمد علي', phone1: '01012345671', phone2: '01112345671', email: 'ahmed@example.com' },
      { customerCode: 'C-202501-0002', name: 'محمد أحمد حسن', phone1: '01012345672', phone2: null, email: null },
      { customerCode: 'C-202501-0003', name: 'فاطمة عبدالله', phone1: '01012345673', phone2: '01112345673', email: 'fatima@example.com' },
      { customerCode: 'C-202501-0004', name: 'عبدالرحمن سعيد', phone1: '01012345674', phone2: null, email: null },
      { customerCode: 'C-202501-0005', name: 'خديجة إبراهيم', phone1: '01012345675', phone2: null, email: 'khadija@example.com' },
      { customerCode: 'C-202501-0006', name: 'يوسف حسين', phone1: '01012345676', phone2: null, email: null },
      { customerCode: 'C-202501-0007', name: 'مريم صالح', phone1: '01012345677', phone2: '01112345677', email: 'mariam@example.com' },
      { customerCode: 'C-202501-0008', name: 'عمر خالد', phone1: '01012345678', phone2: null, email: null },
      { customerCode: 'C-202501-0009', name: 'سارة محمود', phone1: '01012345679', phone2: null, email: 'sara@example.com' },
      { customerCode: 'C-202501-0010', name: 'حسن علي', phone1: '01012345680', phone2: null, email: null },
    ];

    for (const customer of customers) {
      await db.insert(schema.customers).values(customer).onConflictDoNothing();
    }

    // 7. Create Partners
    console.log('Creating partners...');
    const partners = [
      { partnerCode: 'P-001', type: 'Hotel', name: 'فندق النيل الدولي', phones: '0223456789', commissionType: 'percent', commissionValue: 10 },
      { partnerCode: 'P-002', type: 'Transport', name: 'شركة النقل السياحي', phones: '0223456790', commissionType: 'fixed', commissionValue: 50 },
      { partnerCode: 'P-003', type: 'Agency', name: 'وكالة السفر المتحدة', phones: '0223456791', commissionType: 'percent', commissionValue: 15 },
      { partnerCode: 'P-004', type: 'Supplier', name: 'مورد الخدمات السياحية', phones: '0223456792', commissionType: 'percent', commissionValue: 8 },
    ];

    for (const partner of partners) {
      await db.insert(schema.partners).values(partner).onConflictDoNothing();
    }

    // 8. Create Hotels
    console.log('Creating hotels...');
    const hotels = [
      { name: 'فندق شرم الشيخ الدولي', city: 'شرم الشيخ', stars: 5, supplierPartnerId: 1 },
      { name: 'فندق الغردقة بلازا', city: 'الغردقة', stars: 4, supplierPartnerId: 1 },
      { name: 'منتجع دهب ريزورت', city: 'دهب', stars: 4, supplierPartnerId: 1 },
      { name: 'فندق سيوة الصحراوي', city: 'سيوة', stars: 3, supplierPartnerId: 1 },
    ];

    for (const hotel of hotels) {
      await db.insert(schema.hotels).values(hotel).onConflictDoNothing();
    }

    // 9. Create Bus Partners (for bus ownership)
    console.log('Creating bus partners...');
    const busPartners = [
      { name: 'شركة النقل السياحي', contactPerson: 'أحمد محمد', phone: '0223456790', type: 'external', currentBalance: 0, isActive: 1 },
      { name: 'شركة نقل داخلي', contactPerson: 'محمد علي', phone: '0223456791', type: 'external', currentBalance: 0, isActive: 1 },
    ];

    for (const partner of busPartners) {
      await db.insert(schema.busPartners).values(partner).onConflictDoNothing();
    }

    // Get the first bus partner ID
    const firstBusPartner = await db.select().from(schema.busPartners).limit(1).get();

    // 10. Create Buses
    console.log('Creating buses...');
    const buses = [
      { busCode: 'BUS-001', name: 'باص رحلات 1', plateNo: 'أ ب ج 1234', capacity: 50, defaultPricePerSeat: 100, ownerPartnerId: firstBusPartner?.id || null },
      { busCode: 'BUS-002', name: 'باص رحلات 2', plateNo: 'أ ب ج 5678', capacity: 45, defaultPricePerSeat: 120, ownerPartnerId: firstBusPartner?.id || null },
    ];

    for (const bus of buses) {
      await db.insert(schema.buses).values(bus).onConflictDoNothing();
    }

    // 11. Create Bus Trips
    console.log('Creating bus trips...');

    await db.insert(schema.busTrips).values([
      { busId: 1, routeFrom: 'القاهرة', routeTo: 'شرم الشيخ', tripDate: tomorrow, departureTime: '08:00', arrivalTime: '14:00' },
      { busId: 2, routeFrom: 'القاهرة', routeTo: 'الغردقة', tripDate: nextWeek, departureTime: '07:00', arrivalTime: '12:00' },
    ]).onConflictDoNothing();

    // 12. Create Packages
    console.log('Creating packages...');
    const packages = [
      { packageCode: 'PKG-001', title: 'رحلة شرم الشيخ 3 أيام', city: 'شرم الشيخ', nights: 3, basePricePerPerson: 2500, hotelId: 1, includes: 'إقامة + إفطار + عشاء', isActive: true },
      { packageCode: 'PKG-002', title: 'رحلة الغردقة 4 أيام', city: 'الغردقة', nights: 4, basePricePerPerson: 3000, hotelId: 2, includes: 'إقامة + 3 وجبات + رحلة بحرية', isActive: true },
      { packageCode: 'PKG-003', title: 'رحلة دهب 2 أيام', city: 'دهب', nights: 2, basePricePerPerson: 1800, hotelId: 3, includes: 'إقامة + إفطار', isActive: true },
      { packageCode: 'PKG-004', title: 'رحلة سيوة 5 أيام', city: 'سيوة', nights: 5, basePricePerPerson: 3500, hotelId: 4, includes: 'إقامة + 3 وجبات + جولات سياحية', isActive: true },
    ];

    for (const pkg of packages) {
      await db.insert(schema.packages).values(pkg).onConflictDoNothing();
    }

    // 13. Create sample bookings
    console.log('Creating sample bookings...');
    const bookings = [
      {
        bookingCode: 'B-202501-0001',
        customerId: 1,
        customerCode: 'C-202501-0001',
        employeeId: 1,
        partnerId: 3,
        packageId: 1,
        tripDate: tomorrow,
        location: 'شرم الشيخ',
        hotelId: 1,
        nights: 3,
        adultsCount: 2,
        childrenCount: 1,
        basePricePp: 2500,
        childPrice: 1500,
        baseBusSeats: 3,
        baseBusSeatPrice: 100,
        extraBusSeats: 0,
        extraBusSeatPrice: 0,
        roomsCount: 1,
        totalPrice: 6800,
        paidAmount: 4000,
        remainingAmount: 2800,
        discountAmount: 0,
        paymentMethod: 'cash',
        busCollection: 300,
        expensesTotal: 0,
        status: 'partially_paid',
        createdAt: today,
      },
      {
        bookingCode: 'B-202501-0002',
        customerId: 2,
        customerCode: 'C-202501-0002',
        employeeId: 1,
        partnerId: null,
        packageId: 2,
        tripDate: nextWeek,
        location: 'الغردقة',
        hotelId: 2,
        nights: 4,
        adultsCount: 4,
        childrenCount: 0,
        basePricePp: 3000,
        childPrice: 0,
        baseBusSeats: 4,
        baseBusSeatPrice: 120,
        extraBusSeats: 0,
        extraBusSeatPrice: 0,
        roomsCount: 2,
        totalPrice: 12480,
        paidAmount: 12480,
        remainingAmount: 0,
        discountAmount: 520,
        paymentMethod: 'bank_transfer',
        busCollection: 480,
        expensesTotal: 0,
        status: 'paid',
        createdAt: today,
      },
      {
        bookingCode: 'B-202501-0003',
        customerId: 3,
        customerCode: 'C-202501-0003',
        employeeId: 1,
        partnerId: null,
        packageId: 3,
        tripDate: nextWeek,
        location: 'الإسكندرية',
        hotelId: 3,
        nights: 2,
        adultsCount: 2,
        childrenCount: 2,
        basePricePp: 1800,
        childPrice: 900,
        baseBusSeats: 4,
        baseBusSeatPrice: 80,
        extraBusSeats: 0,
        extraBusSeatPrice: 0,
        roomsCount: 1,
        totalPrice: 5720,
        paidAmount: 3000,
        remainingAmount: 2720,
        discountAmount: 0,
        paymentMethod: 'cash',
        busCollection: 320,
        expensesTotal: 0,
        status: 'partially_paid',
        createdAt: today,
      },
    ];

    for (const booking of bookings) {
      await db.insert(schema.bookings).values(booking).onConflictDoNothing();
    }

    // 14. Create Payment Methods
    console.log('Creating payment methods...');
    const paymentMethodsData = [
      { 
        name: 'نقدي', 
        type: 'cash', 
        initialBalance: 50000, 
        currentBalance: 50000, 
        isActive: true, 
        isPrimary: true,
        allowBookingPayments: true,
        allowRefunds: true,
        description: 'الصندوق الرئيسي'
      },
      { 
        name: 'بنك الأهلي', 
        type: 'bank_transfer', 
        accountNumber: '1234567890',
        accountHolderName: 'شركة السياحة المتكاملة',
        bankName: 'بنك الأهلي المصري',
        branchName: 'فرع القاهرة',
        iban: 'EG123456789012345678901234',
        initialBalance: 100000, 
        currentBalance: 100000, 
        isActive: true, 
        isPrimary: false,
        allowBookingPayments: true,
        allowRefunds: true,
        description: 'حساب بنكي رئيسي'
      },
      { 
        name: 'فودافون كاش', 
        type: 'vodafone_cash', 
        accountNumber: '01000000000',
        initialBalance: 20000, 
        currentBalance: 20000, 
        isActive: true, 
        isPrimary: false,
        allowBookingPayments: true,
        allowRefunds: true,
        description: 'محفظة فودافون كاش'
      },
      { 
        name: 'إنستاباي', 
        type: 'instapay', 
        accountNumber: '01000000001',
        initialBalance: 15000, 
        currentBalance: 15000, 
        isActive: true, 
        isPrimary: false,
        allowBookingPayments: true,
        allowRefunds: true,
        description: 'حساب إنستاباي'
      },
    ];

    for (const method of paymentMethodsData) {
      await db.insert(schema.paymentMethods).values(method).onConflictDoNothing();
    }

    // 15. Create Settings
    console.log('Creating settings...');
    const settings = [
      { key: 'company_name', value: 'شركة السياحة المتكاملة', category: 'company', description: 'اسم الشركة' },
      { key: 'company_phone', value: '0223456789', category: 'company', description: 'هاتف الشركة' },
      { key: 'company_address', value: 'القاهرة، مصر', category: 'company', description: 'عنوان الشركة' },
      { key: 'receipt_policy', value: 'سياسة الإلغاء: يتم خصم 50% من المبلغ المدفوع في حالة الإلغاء قبل الرحلة بأقل من 7 أيام.', category: 'receipt', description: 'سياسة الشركة في الإيصال' },
      { key: 'customer_code_prefix', value: 'C-', category: 'codes', description: 'بادئة كود العميل' },
      { key: 'booking_code_prefix', value: 'B-', category: 'codes', description: 'بادئة كود الحجز' },
    ];

    for (const setting of settings) {
      await db.insert(schema.settings).values(setting).onConflictDoNothing();
    }

    console.log('✅ Seeding completed successfully!');
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

seed();


