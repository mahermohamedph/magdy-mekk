/**
 * Seed Bus Types Data
 * بيانات أنواع الحافلات المصرية الحقيقية
 */

import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { busTypes } from './schema/bus-types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Layout configurations for Egyptian buses
const busTypesData = [
  {
    // مرسيدس 600 - الحافلة السياحية الكبيرة
    name: 'مرسيدس 600',
    nameEn: 'Mercedes 600',
    code: 'MB600',
    defaultCapacity: 50,
    seatingLayout: '2+2', // صفين على كل جانب
    layoutConfig: JSON.stringify({
      type: 'mercedes_600',
      rows: 13, // 13 صف
      columns: 4, // 4 أعمدة (2 على كل جانب)
      driver: {
        side: 'left', // السائق على الشمال
        position: 'front'
      },
      doors: [
        {
          side: 'right', // الباب الأمامي على اليمين
          position: 'front',
          rows: [0] // بجانب الصف الأول
        },
        {
          side: 'right', // الباب الخلفي على اليمين
          position: 'middle',
          rows: [6, 7] // في منتصف الحافلة
        }
      ],
      bathroom: {
        present: true,
        position: 'back', // الحمام في الخلف
        rows: [12, 13]
      },
      aislePosition: 'center', // الممر في المنتصف
      seatingPattern: [
        // Row 0: صف السائق - فارغ من اليسار، مقعدان من اليمين
        { row: 0, seats: ['1A', '1B'] }, // يمين فقط
        // Rows 1-5: عادية
        { row: 1, seats: ['2A', '2B', '2C', '2D'] },
        { row: 2, seats: ['3A', '3B', '3C', '3D'] },
        { row: 3, seats: ['4A', '4B', '4C', '4D'] },
        { row: 4, seats: ['5A', '5B', '5C', '5D'] },
        { row: 5, seats: ['6A', '6B', '6C', '6D'] },
        // Row 6-7: بجانب الباب الخلفي
        { row: 6, seats: ['7A', '7B', '7C', '7D'] },
        { row: 7, seats: ['8A', '8B', '8C', '8D'] },
        // Rows 8-11: عادية
        { row: 8, seats: ['9A', '9B', '9C', '9D'] },
        { row: 9, seats: ['10A', '10B', '10C', '10D'] },
        { row: 10, seats: ['11A', '11B', '11C', '11D'] },
        { row: 11, seats: ['12A', '12B', '12C', '12D'] },
        // Row 12: الصف الأخير قبل الحمام
        { row: 12, seats: ['13A', '13B', '13C', '13D'] },
      ],
      totalSeats: 50
    }),
    defaultVipSeats: JSON.stringify(['1A', '1B', '2A', '2B', '2C', '2D', '3A', '3B', '3C', '3D']),
    description: 'حافلة مرسيدس 600 سياحية فاخرة - 50 مقعد - مناسبة للرحلات الطويلة',
  },
  {
    // مرسيدس 500 - حافلة سياحية متوسطة
    name: 'مرسيدس 500',
    nameEn: 'Mercedes 500',
    code: 'MB500',
    defaultCapacity: 45,
    seatingLayout: '2+2',
    layoutConfig: JSON.stringify({
      type: 'mercedes_500',
      rows: 12,
      columns: 4,
      driver: {
        side: 'left',
        position: 'front'
      },
      doors: [
        {
          side: 'right',
          position: 'front',
          rows: [0]
        },
        {
          side: 'right',
          position: 'middle',
          rows: [6]
        }
      ],
      bathroom: {
        present: true,
        position: 'back',
        rows: [11, 12]
      },
      aislePosition: 'center',
      seatingPattern: [
        { row: 0, seats: ['1A', '1B'] },
        { row: 1, seats: ['2A', '2B', '2C', '2D'] },
        { row: 2, seats: ['3A', '3B', '3C', '3D'] },
        { row: 3, seats: ['4A', '4B', '4C', '4D'] },
        { row: 4, seats: ['5A', '5B', '5C', '5D'] },
        { row: 5, seats: ['6A', '6B', '6C', '6D'] },
        { row: 6, seats: ['7A', '7B', '7C', '7D'] },
        { row: 7, seats: ['8A', '8B', '8C', '8D'] },
        { row: 8, seats: ['9A', '9B', '9C', '9D'] },
        { row: 9, seats: ['10A', '10B', '10C', '10D'] },
        { row: 10, seats: ['11A', '11B', '11C', '11D'] },
        { row: 11, seats: ['12A', '12B', '12C'] }, // 3 مقاعد فقط
      ],
      totalSeats: 45
    }),
    defaultVipSeats: JSON.stringify(['1A', '1B', '2A', '2B', '2C', '2D']),
    description: 'حافلة مرسيدس 500 سياحية - 45 مقعد - مناسبة للرحلات المتوسطة',
  },
  {
    // كوستر - حافلة صغيرة
    name: 'كوستر',
    nameEn: 'Coaster',
    code: 'COAST',
    defaultCapacity: 27,
    seatingLayout: '2+2',
    layoutConfig: JSON.stringify({
      type: 'coaster',
      rows: 7,
      columns: 4,
      driver: {
        side: 'left',
        position: 'front'
      },
      doors: [
        {
          side: 'right',
          position: 'front',
          rows: [0]
        }
      ],
      bathroom: {
        present: false
      },
      aislePosition: 'center',
      seatingPattern: [
        { row: 0, seats: ['1A', '1B'] }, // بجانب السائق
        { row: 1, seats: ['2A', '2B', '2C', '2D'] },
        { row: 2, seats: ['3A', '3B', '3C', '3D'] },
        { row: 3, seats: ['4A', '4B', '4C', '4D'] },
        { row: 4, seats: ['5A', '5B', '5C', '5D'] },
        { row: 5, seats: ['6A', '6B', '6C', '6D'] },
        { row: 6, seats: ['7A', '7B', '7C', '7D'] },
        { row: 7, seats: ['8A', '8B', '8C'] }, // صف أخير 3 مقاعد
      ],
      totalSeats: 27
    }),
    defaultVipSeats: JSON.stringify(['1A', '1B', '2A', '2B']),
    description: 'كوستر - 27 مقعد - مناسبة للمجموعات الصغيرة والرحلات القصيرة',
  },
  {
    // هاي إيس - ميكروباص
    name: 'هاي إيس',
    nameEn: 'Hiace',
    code: 'HIACE',
    defaultCapacity: 14,
    seatingLayout: '2+2',
    layoutConfig: JSON.stringify({
      type: 'hiace',
      rows: 4,
      columns: 4,
      driver: {
        side: 'left',
        position: 'front'
      },
      doors: [
        {
          side: 'right',
          position: 'middle',
          rows: [1]
        }
      ],
      bathroom: {
        present: false
      },
      aislePosition: 'center',
      seatingPattern: [
        { row: 0, seats: ['1A', '1B'] }, // خلف السائق
        { row: 1, seats: ['2A', '2B', '2C', '2D'] },
        { row: 2, seats: ['3A', '3B', '3C', '3D'] },
        { row: 3, seats: ['4A', '4B', '4C', '4D'] },
      ],
      totalSeats: 14
    }),
    defaultVipSeats: JSON.stringify(['1A', '1B', '2A', '2B']),
    description: 'هاي إيس - 14 مقعد - ميكروباص مريح للمجموعات الصغيرة',
  },
  {
    // مينى باص - ميكروباص صغير
    name: 'مينى باص',
    nameEn: 'Minibus',
    code: 'MINI',
    defaultCapacity: 15,
    seatingLayout: '2+2',
    layoutConfig: JSON.stringify({
      type: 'minibus',
      rows: 4,
      columns: 4,
      driver: {
        side: 'left',
        position: 'front'
      },
      doors: [
        {
          side: 'right',
          position: 'middle',
          rows: [1]
        }
      ],
      bathroom: {
        present: false
      },
      aislePosition: 'center',
      seatingPattern: [
        { row: 0, seats: ['1A', '1B'] }, // خلف السائق
        { row: 1, seats: ['2A', '2B', '2C', '2D'] },
        { row: 2, seats: ['3A', '3B', '3C', '3D'] },
        { row: 3, seats: ['4A', '4B', '4C', '4D'] },
        { row: 4, seats: ['5A'] }, // مقعد واحد في الآخر
      ],
      totalSeats: 15
    }),
    defaultVipSeats: JSON.stringify(['1A', '1B']),
    description: 'مينى باص - 15 مقعد - مناسب للمجموعات الصغيرة',
  },
];

async function seedBusTypes() {
  console.log('🚌 Seeding bus types data...\n');
  
  try {
    const dbPath = path.resolve(__dirname, '../../data/app.db');
    
    if (!fs.existsSync(dbPath)) {
      console.error('❌ Database not found at:', dbPath);
      process.exit(1);
    }
    
    const sqlite = new Database(dbPath);
    const db = drizzle(sqlite);
    
    // Check if data already exists
    const existing = await db.select().from(busTypes).all();
    
    if (existing.length > 0) {
      console.log('⚠️  Bus types already exist. Skipping seed.');
      console.log(`   Found ${existing.length} existing types.\n`);
      
      // Show existing types
      existing.forEach((type: any) => {
        console.log(`   ✓ ${type.name} (${type.code})`);
      });
      
      sqlite.close();
      return;
    }
    
    // Insert bus types
    for (const busType of busTypesData) {
      await db.insert(busTypes).values(busType);
      console.log(`✅ Added: ${busType.name} (${busType.code}) - ${busType.defaultCapacity} seats`);
    }
    
    console.log('\n🎉 Bus types seeded successfully!');
    console.log(`   Total types added: ${busTypesData.length}`);
    
    sqlite.close();
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  }
}

seedBusTypes();
