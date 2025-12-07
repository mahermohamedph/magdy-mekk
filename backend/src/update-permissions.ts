/**
 * 🚀 تحديث نظام الصلاحيات الشامل
 */

import { seedAllPermissions } from './utils/permissions-seeder.js';

async function main() {
    console.log('');
    console.log('='.repeat(70));
    console.log('    🎯 تحديث نظام الأدوار والصلاحيات - النسخة النهائية');
    console.log('='.repeat(70));
    console.log('');

    try {
        await seedAllPermissions();

        console.log('');
        console.log('='.repeat(70));
        console.log('✅ اكتمل بنجاح!');
        console.log('='.repeat(70));
        console.log('');
        console.log('📋 الخطوات التالية:');
        console.log('');
        console.log('   1️⃣  في المتصفح: Ctrl + Shift + R');
        console.log('   2️⃣  تسجيل خروج → تسجيل دخول');
        console.log('   3️⃣  الإعدادات → الأدوار والصلاحيات');
        console.log('');
        console.log('🎯 مثال للاستخدام:');
        console.log('');
        console.log('   لإنشاء موظف يفتح حجوزات الشركات B2B فقط:');
        console.log('   1. أنشئ دور جديد اسمه: "موظف B2B"');
        console.log('   2. اختر من الصلاحيات:');
        console.log('      ✅ company_bookings → view');
        console.log('      ✅ company_bookings → create');
        console.log('      ✅ company_bookings → update ');
        console.log('      ✅ company_bookings → print');
        console.log('      ❌ company_bookings → set_cost (لا - محجوزة للإدارة)');
        console.log('      ❌ company_bookings → view_profit (لا - محجوزة للإدارة)');
        console.log('   3. احفظ الدور');
        console.log('   4. أنشئ مستخدم جديد وعيّن له هذا الدور');
        console.log('');
        console.log('✨ الموظف الآن سيرى في القائمة الجانبية:');
        console.log('   • لوحة التحكم');
        console.log('   • حجوزات الشركات B2B فقط!');
        console.log('');

        process.exit(0);
    } catch (error) {
        console.error('');
        console.error('='.repeat(70));
        console.error('❌ فشل!');
        console.error('='.repeat(70));
        console.error('');
        console.error(error);
        console.error('');
        process.exit(1);
    }
}

main();
