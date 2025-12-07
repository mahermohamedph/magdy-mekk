import { db } from '../db/index.js';
import { airlines } from '../db/schema/flights.js';

console.log('🌍 Seeding Airlines data...\n');

const airlinesData = [
    {
        code: 'MS',
        nameAr: 'مصر للطيران',
        nameEn: 'Egypt Air',
        country: 'Egypt',
        phone: '+202-2267-4000',
        email: 'info@egyptair.com',
        website: 'https://www.egyptair.com',
        accountType: 'supplier',
        creditLimit: 100000,
        paymentTerms: 'Net 30',
        currentBalance: 0,
        totalDebit: 0,
        totalCredit: 0,
        isActive: true,
        notes: 'الناقل الوطني لمصر',
        createdAt: new Date().toISOString(),
    },
    {
        code: 'EK',
        nameAr: 'طيران الإمارات',
        nameEn: 'Emirates',
        country: 'UAE',
        phone: '+971-4-214-4444',
        email: 'info@emirates.com',
        website: 'https://www.emirates.com',
        accountType: 'supplier',
        creditLimit: 200000,
        paymentTerms: 'Net 30',
        currentBalance: 0,
        totalDebit: 0,
        totalCredit: 0,
        isActive: true,
        notes: 'من أكبر شركات الطيران في العالم',
        createdAt: new Date().toISOString(),
    },
    {
        code: 'SV',
        nameAr: 'الخطوط السعودية',
        nameEn: 'Saudi Arabian Airlines',
        country: 'Saudi Arabia',
        phone: '+966-9200-05055',
        email: 'info@saudia.com',
        website: 'https://www.saudia.com',
        accountType: 'supplier',
        creditLimit: 150000,
        paymentTerms: 'Net 30',
        currentBalance: 0,
        totalDebit: 0,
        totalCredit: 0,
        isActive: true,
        notes: 'الناقل الوطني للمملكة العربية السعودية',
        createdAt: new Date().toISOString(),
    },
    {
        code: 'QR',
        nameAr: 'الخطوط الجوية القطرية',
        nameEn: 'Qatar Airways',
        country: 'Qatar',
        phone: '+974-4023-0000',
        email: 'info@qatarairways.com',
        website: 'https://www.qatarairways.com',
        accountType: 'supplier',
        creditLimit: 200000,
        paymentTerms: 'Net 30',
        currentBalance: 0,
        totalDebit: 0,
        totalCredit: 0,
        isActive: true,
        notes: 'إحدى أفضل شركات الطيران في العالم',
        createdAt: new Date().toISOString(),
    },
    {
        code: 'TK',
        nameAr: 'الخطوط الجوية التركية',
        nameEn: 'Turkish Airlines',
        country: 'Turkey',
        phone: '+90-850-333-0849',
        email: 'info@turkishairlines.com',
        website: 'https://www.turkishairlines.com',
        accountType: 'supplier',
        creditLimit: 150000,
        paymentTerms: 'Net 30',
        currentBalance: 0,
        totalDebit: 0,
        totalCredit: 0,
        isActive: true,
        notes: 'تطير لأكثر من 300 وجهة حول العالم',
        createdAt: new Date().toISOString(),
    },
];

try {
    // Check if airlines already exist
    const existing = await db.select().from(airlines).all();

    if (existing.length > 0) {
        console.log(`ℹ️  Found ${existing.length} existing airlines. Skipping seed...`);
        process.exit(0);
    }

    // Insert airlines
    for (const airline of airlinesData) {
        const inserted = await db.insert(airlines)
            .values(airline)
            .returning()
            .get();

        console.log(`✅ ${airline.nameAr} (${airline.code}) - ID: ${inserted.id}`);
    }

    console.log(`\n🎉 Successfully seeded ${airlinesData.length} airlines!`);
    process.exit(0);
} catch (error) {
    console.error('❌ Error seeding airlines:', error);
    process.exit(1);
}
