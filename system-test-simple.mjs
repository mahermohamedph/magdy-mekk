#!/usr/bin/env node
/**
 * 🔍 نظام الفحص الشامل للنظام - نسخة مبسطة
 * ====================================
 * يفحص جميع الـ 23 صفحة والمكونات والـ APIs
 * ويبلغ عن أي مشاكل أو أخطاء
 */

import http from 'http';

const API_BASE = 'http://localhost:7700/api';

// Token للمصادقة
let authToken = '';

// 📊 إحصائيات الفحص
const stats = {
    totalTests: 0,
    passed: 0,
    failed: 0,
    errors: [],
};

// 🎨 Helper Functions
const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m',
    white: '\x1b[37m',
    bgBlue: '\x1b[44m',
};

const log = {
    success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
    error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
    warning: (msg) => console.log(`${colors.yellow}⚠️  ${msg}${colors.reset}`),
    info: (msg) => console.log(`${colors.blue}ℹ️  ${msg}${colors.reset}`),
    section: (msg) => console.log(`\n${colors.bgBlue}${colors.white} ${msg} ${colors.reset}\n`),
};

// HTTP Request Helper
function makeRequest(options, data = null) {
    return new Promise((resolve, reject) => {
        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', (chunk) => body += chunk);
            res.on('end', () => {
                try {
                    resolve({
                        status: res.statusCode,
                        data: body ? JSON.parse(body) : null
                    });
                } catch (e) {
                    resolve({ status: res.statusCode, data: body });
                }
            });
        });

        req.on('error', reject);
        if (data) req.write(JSON.stringify(data));
        req.end();
    });
}

// 🔐 Authentication Test
async function testAuthentication() {
    log.section('اختبار المصادقة (Authentication)');

    try {
        stats.totalTests++;
        const result = await makeRequest({
            hostname: 'localhost',
            port: 7700,
            path: '/api/auth/login',
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        }, {
            email: 'admin@tourism.com',
            password: 'admin123',
        });

        if (result.status === 200 && result.data?.token) {
            authToken = result.data.token;
            log.success('تم تسجيل الدخول بنجاح');
            stats.passed++;
            return true;
        } else {
            log.error('فشل تسجيل الدخول');
            stats.failed++;
            stats.errors.push('Authentication failed');
            return false;
        }
    } catch (error) {
        log.error(`خطأ في المصادقة: ${error.message}`);
        stats.failed++;
        stats.errors.push(`Authentication error: ${error.message}`);
        return false;
    }
}

// 🧪 API Test Helper
async function testAPI(name, method, path, data = null, expectedStatus = 200) {
    stats.totalTests++;
    process.stdout.write(`⏳ ${name}... `);

    try {
        const result = await makeRequest({
            hostname: 'localhost',
            port: 7700,
            path: `/api${path}`,
            method,
            headers: {
                'Content-Type': 'application/json',
                ...(authToken && { 'Authorization': `Bearer ${authToken}` })
            }
        }, data);

        if (result.status === expectedStatus || (result.status >= 200 && result.status < 300)) {
            console.log(`${colors.green}✅${colors.reset}`);
            stats.passed++;
            return { success: true, data: result.data };
        } else {
            console.log(`${colors.red}❌ (Status: ${result.status})${colors.reset}`);
            stats.failed++;
            stats.errors.push(`${name}: Expected ${expectedStatus}, got ${result.status}`);
            return { success: false, error: result.data };
        }
    } catch (error) {
        console.log(`${colors.red}❌ (Error: ${error.message})${colors.reset}`);
        stats.failed++;
        stats.errors.push(`${name}: ${error.message}`);
        return { success: false, error: error.message };
    }
}

// 📄 اختبار كل الصفحات
async function testAllPages() {
    log.section('اختبار جميع الصفحات (23 صفحة)');

    const pages = [
        { name: '1. لوحة التحكم', path: '/dashboard/stats' },
        { name: '2. الحجوزات', path: '/bookings' },
        { name: '3. العملاء', path: '/customers' },
        { name: '4. الباكدجات', path: '/packages' },
        { name: '5. الفنادق', path: '/hotels' },
        { name: '6. شركات الباصات', path: '/buses/companies' },
        { name: '7. رحلات الباصات', path: '/buses/trips' },
        { name: '8. حجوزات الطيران', path: '/flight-bookings' },
        { name: '9. شركات الطيران', path: '/flights/airlines' },
        { name: '10. التأشيرات', path: '/visas/applications' },
        { name: '11. العمرة والحج', path: '/pilgrimage/bookings' },
        { name: '12. المجموعات', path: '/groups' },
        { name: '13. المدفوعات', path: '/payments' },
        { name: '14. المصروفات', path: '/expenses' },
        { name: '15. الخزينة', path: '/treasury/summary' },
        { name: '16. طرق الدفع', path: '/payment-methods' },
        { name: '17. المحاسبة', path: '/accounting/accounts' },
        { name: '18. الشركاء', path: '/partners' },
        { name: '19. الموردين', path: '/suppliers' },
        { name: '20. الشركات', path: '/companies' },
        { name: '21. المستخدمين', path: '/users' },
        { name: '22. الصلاحيات', path: '/roles' },
        { name: '23. الإعدادات', path: '/settings' },
    ];

    for (const page of pages) {
        await testAPI(page.name, 'GET', page.path);
    }
}

// ✈️ اختبار نظام الطيران
async function testFlightSystem() {
    log.section('اختبار نظام الطيران');

    await testAPI('جلب شركات الطيران', 'GET', '/flights/airlines');
    await testAPI('جلب حجوزات الطيران', 'GET', '/flight-bookings');
    await testAPI('إحصائيات الطيران', 'GET', '/flight-bookings/stats');
}

// 🚌 اختبار نظام الباصات
async function testBusSystem() {
    log.section('اختبار نظام الباصات');

    await testAPI('شركات الباصات', 'GET', '/buses/companies');
    await testAPI('رحلات الباصات', 'GET', '/buses/trips');
    await testAPI('إحصائيات الباصات', 'GET', '/buses/stats');
}

// 💰 اختبار النظام المالي
async function testFinancialSystem() {
    log.section('اختبار النظام المالي');

    await testAPI('طرق الدفع', 'GET', '/payment-methods');
    await testAPI('ملخص الخزينة', 'GET', '/treasury/summary');
    await testAPI('حسابات المحاسبة', 'GET', '/accounting/accounts');
    await testAPI('المدفوعات', 'GET', '/payments');
}

// 👥 اختبار إدارة المستخدمين
async function testUserManagement() {
    log.section('اختبار إدارة المستخدمين');

    await testAPI('المستخدمين', 'GET', '/users');
    await testAPI('الأدوار', 'GET', '/roles');
}

// 🏥 اختبار صحة النظام
async function testSystemHealth() {
    log.section('اختبار صحة النظام');

    try {
        stats.totalTests++;
        const result = await makeRequest({
            hostname: 'localhost',
            port: 7700,
            path: '/health',
            method: 'GET'
        });

        if (result.status === 200 && result.data?.status === 'ok') {
            log.success('النظام يعمل بشكل صحيح');
            stats.passed++;
        } else {
            log.error('النظام به مشاكل');
            stats.failed++;
        }
    } catch (error) {
        log.error(`خطأ في فحص صحة النظام: ${error.message}`);
        stats.failed++;
    }
}

// 📈 عرض التقرير النهائي
function displayReport() {
    console.log('\n' + '='.repeat(60));
    log.section('📊 تقرير الفحص الشامل النهائي');

    const successRate = (stats.passed / stats.totalTests) * 100;

    console.log(`${colors.cyan}إحصائيات الاختبار:${colors.reset}`);
    console.log(`${colors.blue}  إجمالي الاختبارات: ${stats.totalTests}${colors.reset}`);
    console.log(`${colors.green}  ✅ نجح: ${stats.passed} (${successRate.toFixed(1)}%)${colors.reset}`);
    console.log(`${colors.red}  ❌ فشل: ${stats.failed} (${(100 - successRate).toFixed(1)}%)${colors.reset}`);

    if (stats.errors.length > 0) {
        console.log(`\n${colors.red}🔥 الأخطاء المكتشفة:${colors.reset}`);
        stats.errors.forEach((error, index) => {
            console.log(`${colors.red}  ${index + 1}. ${error}${colors.reset}`);
        });
    }

    console.log('\n' + '='.repeat(60));

    // النتيجة النهائية
    if (successRate >= 95) {
        console.log(`${colors.green}\n🎉 ممتاز! النظام يعمل بشكل ممتاز${colors.reset}`);
    } else if (successRate >= 80) {
        console.log(`${colors.yellow}\n✅ جيد! النظام يعمل بشكل جيد${colors.reset}`);
    } else if (successRate >= 60) {
        console.log(`${colors.yellow}\n⚠️  متوسط! توجد مشاكل تحتاج إلى إصلاح${colors.reset}`);
    } else {
        console.log(`${colors.red}\n❌ سيء! النظام به مشاكل كبيرة${colors.reset}`);
    }

    console.log('\n');
}

// 🚀 تشغيل جميع الاختبارات
async function runAllTests() {
    console.log(`${colors.cyan}\n🔍 بدء الفحص الشامل لنظام إدارة السياحة\n${colors.reset}`);
    console.log('='.repeat(60) + '\n');

    await testSystemHealth();

    const authSuccess = await testAuthentication();
    if (!authSuccess) {
        log.error('فشل تسجيل الدخول. لا يمكن متابعة الاختبارات.');
        displayReport();
        return;
    }

    await testAllPages();
    await testFlightSystem();
    await testBusSystem();
    await testFinancialSystem();
    await testUserManagement();

    displayReport();
}

// Run the tests
runAllTests().catch((error) => {
    console.error(`${colors.red}\n❌ خطأ فادح في تشغيل الاختبارات:${colors.reset}`);
    console.error(error);
    process.exit(1);
});
