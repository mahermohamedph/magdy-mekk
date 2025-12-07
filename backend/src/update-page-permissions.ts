/**
 * 🚀 Script لتحديث نظام الصلاحيات الجديد - على مستوى الصفحات
 */

import { seedAllPagePermissions } from './utils/pages-permissions-seeder.js';

async function main() {
    console.log('');
    console.log('='.repeat(70));
    console.log('         🎯 تحديث نظام الصلاحيات - على مستوى الصفحات');
    console.log('='.repeat(70));
    console.log('');

    try {
        await seedAllPagePermissions();

        console.log('');
        console.log('='.repeat(70));
        console.log('✅ اكتمل التحديث بنجاح!');
        console.log('='.repeat(70));
        console.log('');
        console.log('📋 الخطوات التالية:');
        console.log('');
        console.log('   1️⃣  في المتصفح: اضغط Ctrl + Shift + R لتحديث الصفحة');
        console.log('   2️⃣  تسجيل الخروج ثم تسجيل الدخول مرة أخرى');
        console.log('   3️⃣  انتقل إلى: الإعدادات → الأدوار والصلاحيات');
        console.log('   4️⃣  أنشئ دور جديد أو عدِّل دور موجود');
        console.log('   5️⃣  اختر الصفحات المطلوبة بدقة متناهية!');
        console.log('');
        console.log('💡 مثال: يمكنك الآن إنشاء دور "موظف B2B" يرى فقط:');
        console.log('   • حجوزات الشركات (B2B)');
        console.log('   • الصلاحيات: عرض، إضافة، تعديل، طباعة');
        console.log('');

        process.exit(0);
    } catch (error) {
        console.error('');
        console.error('='.repeat(70));
        console.error('❌ فشل التحديث!');
        console.error('='.repeat(70));
        console.error('');
        console.error('الخطأ:', error);
        console.error('');
        process.exit(1);
    }
}

main();
