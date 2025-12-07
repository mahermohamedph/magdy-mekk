/**
 * سكربت اختبار شامل للنظام
 * يفحص كل الصفحات والـ APIs ويجرب العمليات الأساسية
 * 
 * تشغيل: node system-full-test.mjs
 */

const API_BASE = 'http://localhost:7700/api';
const FRONTEND_BASE = 'http://localhost:7701';

// ألوان للـ console
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
};

const log = {
  info: (msg) => console.log(`${colors.blue}ℹ ${msg}${colors.reset}`),
  success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
  warn: (msg) => console.log(`${colors.yellow}⚠️ ${msg}${colors.reset}`),
  section: (msg) => console.log(`\n${colors.magenta}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${colors.reset}\n${colors.cyan}📋 ${msg}${colors.reset}\n${colors.magenta}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${colors.reset}`),
};

// تخزين الأخطاء
const errors = [];
const warnings = [];
const successes = [];

// توكن المصادقة
let authToken = null;
let currentUser = null;

// Helper للـ API requests
async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(authToken ? { 'Authorization': `Bearer ${authToken}` } : {}),
    ...options.headers,
  };

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    const data = await response.json().catch(() => ({}));
    
    return {
      ok: response.ok,
      status: response.status,
      data,
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      error: error.message,
    };
  }
}

// Helper للتحقق من صفحة الـ Frontend
async function checkFrontendPage(path, name) {
  try {
    const response = await fetch(`${FRONTEND_BASE}${path}`);
    if (response.ok) {
      successes.push(`صفحة ${name} (${path})`);
      log.success(`صفحة ${name} متاحة`);
      return true;
    } else {
      errors.push(`صفحة ${name} (${path}) - Status: ${response.status}`);
      log.error(`صفحة ${name} غير متاحة - Status: ${response.status}`);
      return false;
    }
  } catch (error) {
    errors.push(`صفحة ${name} (${path}) - Error: ${error.message}`);
    log.error(`صفحة ${name} فشل الاتصال - ${error.message}`);
    return false;
  }
}

// ==================== الاختبارات ====================

async function testServerConnection() {
  log.section('اختبار الاتصال بالسيرفرات');
  
  // Backend
  try {
    const response = await fetch(`${API_BASE.replace('/api', '')}`);
    log.success(`Backend متاح على ${API_BASE.replace('/api', '')}`);
  } catch (error) {
    errors.push(`Backend غير متاح: ${error.message}`);
    log.error(`Backend غير متاح: ${error.message}`);
    return false;
  }

  // Frontend
  try {
    const response = await fetch(FRONTEND_BASE);
    log.success(`Frontend متاح على ${FRONTEND_BASE}`);
  } catch (error) {
    errors.push(`Frontend غير متاح: ${error.message}`);
    log.error(`Frontend غير متاح: ${error.message}`);
    return false;
  }

  return true;
}

async function testAuthentication() {
  log.section('اختبار تسجيل الدخول');

  // قائمة المستخدمين للمحاولة
  const credentials = [
    { email: 'admin@example.com', password: 'admin123' },
    { email: 'admin@example.com', password: 'Admin@123' },
    { email: 'admin@example.com', password: '123456' },
  ];

  for (const cred of credentials) {
    const loginResult = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(cred),
    });

    if (loginResult.ok && loginResult.data.token) {
      authToken = loginResult.data.token;
      currentUser = loginResult.data.user;
      successes.push('تسجيل الدخول كمدير');
      log.success(`تم تسجيل الدخول كـ: ${currentUser?.name || cred.email}`);
      return true;
    }
  }

  // لو فشلت كل المحاولات، نحاول إنشاء مستخدم اختبار
  log.warn('فشل تسجيل الدخول بالبيانات المعروفة');
  log.info('جاري المتابعة بدون مصادقة (بعض الاختبارات ستفشل)...');
  warnings.push('تسجيل الدخول: فشل - البيانات غير صحيحة');
  return false;
}

async function testAPIEndpoints() {
  log.section('اختبار نقاط الـ API');

  const endpoints = [
    { path: '/users', name: 'المستخدمين', method: 'GET' },
    { path: '/roles', name: 'الأدوار', method: 'GET' },
    { path: '/customers', name: 'العملاء', method: 'GET' },
    { path: '/bookings', name: 'الحجوزات', method: 'GET' },
    { path: '/hotels', name: 'الفنادق', method: 'GET' },
    { path: '/payment-methods', name: 'طرق الدفع', method: 'GET' },
    { path: '/payment-methods/balances', name: 'أرصدة الحسابات', method: 'GET' },
    { path: '/companies', name: 'الشركات', method: 'GET' },
    { path: '/airlines', name: 'شركات الطيران', method: 'GET' },
    { path: '/flight-bookings', name: 'حجوزات الطيران', method: 'GET' },
    { path: '/pilgrimage/bookings', name: 'حجوزات الحج والعمرة', method: 'GET' },
    { path: '/visas/applications', name: 'طلبات التأشيرات', method: 'GET' },
    { path: '/buses/trips', name: 'رحلات الحافلات', method: 'GET' },
    { path: '/expenses', name: 'المصروفات', method: 'GET' },
    { path: '/account-transactions', name: 'حركات الحسابات', method: 'GET' },
    { path: '/accountant-transfers', name: 'تحويلات المحاسب', method: 'GET' },
    { path: '/notifications', name: 'الإشعارات', method: 'GET' },
    { path: '/dashboard/stats', name: 'إحصائيات لوحة التحكم', method: 'GET' },
  ];

  let passed = 0;
  let failed = 0;

  for (const endpoint of endpoints) {
    const result = await apiRequest(endpoint.path, { method: endpoint.method });
    
    if (result.ok) {
      passed++;
      successes.push(`API: ${endpoint.name}`);
      const count = Array.isArray(result.data?.data) ? result.data.data.length : 
                    Array.isArray(result.data) ? result.data.length : '?';
      log.success(`${endpoint.name}: ${count} سجل`);
    } else if (result.status === 401) {
      warnings.push(`API: ${endpoint.name} (يحتاج مصادقة)`);
      log.warn(`${endpoint.name}: يحتاج مصادقة`);
    } else if (result.status === 403) {
      warnings.push(`API: ${endpoint.name} (لا توجد صلاحية)`);
      log.warn(`${endpoint.name}: لا توجد صلاحية`);
    } else {
      failed++;
      errors.push(`API: ${endpoint.name} - ${result.data?.error || result.error || 'خطأ'}`);
      log.error(`${endpoint.name}: ${result.data?.error || result.error || 'خطأ'}`);
    }
  }

  log.info(`نتيجة APIs: ${passed} نجح، ${failed} فشل، ${warnings.length} تحذير`);
}

async function testAccountantTransfersSystem() {
  log.section('اختبار نظام تحويلات المحاسب');

  // جلب التحويلات المعلقة
  const pendingResult = await apiRequest('/accountant-transfers?status=pending');
  if (pendingResult.ok) {
    const count = pendingResult.data?.data?.length || 0;
    log.success(`التحويلات المعلقة: ${count}`);
    successes.push('جلب التحويلات المعلقة');
  } else {
    log.error(`فشل جلب التحويلات المعلقة: ${pendingResult.data?.error}`);
    errors.push(`تحويلات المحاسب: ${pendingResult.data?.error}`);
  }

  // جلب التحويلات المؤكدة
  const confirmedResult = await apiRequest('/accountant-transfers?status=confirmed');
  if (confirmedResult.ok) {
    const count = confirmedResult.data?.data?.length || 0;
    log.success(`التحويلات المؤكدة: ${count}`);
  }

  // جلب التحويلات المرتجعة
  const returnedResult = await apiRequest('/accountant-transfers?status=returned');
  if (returnedResult.ok) {
    const count = returnedResult.data?.data?.length || 0;
    log.success(`التحويلات المرتجعة: ${count}`);
  }

  // اختبار إنشاء تحويل جديد (اختبار فقط)
  log.info('اختبار إنشاء تحويل جديد...');
  const createResult = await apiRequest('/accountant-transfers', {
    method: 'POST',
    body: JSON.stringify({
      sourceType: 'booking',
      sourceId: 999999, // ID وهمي للاختبار
      sourceCode: 'TEST-' + Date.now(),
      customerName: 'عميل اختبار',
      amount: 100,
      notes: 'تحويل اختباري - يمكن حذفه',
    }),
  });

  if (createResult.ok) {
    log.success('تم إنشاء تحويل اختباري بنجاح');
    successes.push('إنشاء تحويل محاسب');
  } else if (createResult.data?.error?.includes('يوجد تحويل')) {
    log.warn('يوجد تحويل مسبق لهذا المصدر');
  } else {
    log.warn(`إنشاء تحويل: ${createResult.data?.error || 'خطأ'}`);
  }
}

async function testBookingsSystem() {
  log.section('اختبار نظام الحجوزات');

  // جلب الحجوزات
  const bookingsResult = await apiRequest('/bookings');
  if (bookingsResult.ok) {
    const count = bookingsResult.data?.data?.length || 0;
    log.success(`عدد الحجوزات: ${count}`);
    successes.push('جلب الحجوزات');

    // عرض بعض التفاصيل
    if (count > 0) {
      const sample = bookingsResult.data.data[0];
      log.info(`  آخر حجز: ${sample.booking?.bookingCode || sample.bookingCode || 'N/A'}`);
    }
  } else {
    errors.push(`الحجوزات: ${bookingsResult.data?.error}`);
    log.error(`فشل جلب الحجوزات: ${bookingsResult.data?.error}`);
  }

  // جلب العملاء
  const customersResult = await apiRequest('/customers');
  if (customersResult.ok) {
    const count = customersResult.data?.data?.length || customersResult.data?.length || 0;
    log.success(`عدد العملاء: ${count}`);
  }

  // جلب الفنادق
  const hotelsResult = await apiRequest('/hotels');
  if (hotelsResult.ok) {
    const count = hotelsResult.data?.data?.length || hotelsResult.data?.length || 0;
    log.success(`عدد الفنادق: ${count}`);
  }
}

async function testFlightsSystem() {
  log.section('اختبار نظام الطيران');

  // شركات الطيران
  const airlinesResult = await apiRequest('/airlines');
  if (airlinesResult.ok) {
    const count = airlinesResult.data?.data?.length || airlinesResult.data?.length || 0;
    log.success(`شركات الطيران: ${count}`);
    successes.push('جلب شركات الطيران');
  }

  // حجوزات الطيران
  const flightBookingsResult = await apiRequest('/flight-bookings');
  if (flightBookingsResult.ok) {
    const count = flightBookingsResult.data?.data?.length || 0;
    log.success(`حجوزات الطيران: ${count}`);
  }
}

async function testPilgrimageSystem() {
  log.section('اختبار نظام الحج والعمرة');

  // البرامج
  const programsResult = await apiRequest('/pilgrimage/programs');
  if (programsResult.ok) {
    const count = programsResult.data?.data?.length || programsResult.data?.length || 0;
    log.success(`برامج الحج والعمرة: ${count}`);
    successes.push('جلب برامج الحج والعمرة');
  }

  // الحجوزات
  const bookingsResult = await apiRequest('/pilgrimage/bookings');
  if (bookingsResult.ok) {
    const count = bookingsResult.data?.data?.length || 0;
    log.success(`حجوزات الحج والعمرة: ${count}`);
  }
}

async function testBusesSystem() {
  log.section('اختبار نظام الحافلات');

  // الحافلات
  const busesResult = await apiRequest('/buses');
  if (busesResult.ok) {
    const count = busesResult.data?.data?.length || busesResult.data?.length || 0;
    log.success(`الحافلات: ${count}`);
    successes.push('جلب الحافلات');
  }

  // الرحلات
  const tripsResult = await apiRequest('/buses/trips');
  if (tripsResult.ok) {
    const count = tripsResult.data?.data?.length || tripsResult.data?.length || 0;
    log.success(`رحلات الحافلات: ${count}`);
  }
}

async function testVisasSystem() {
  log.section('اختبار نظام التأشيرات');

  // أنواع التأشيرات
  const typesResult = await apiRequest('/visas/types');
  if (typesResult.ok) {
    const count = typesResult.data?.data?.length || typesResult.data?.length || 0;
    log.success(`أنواع التأشيرات: ${count}`);
    successes.push('جلب أنواع التأشيرات');
  }

  // طلبات التأشيرات
  const applicationsResult = await apiRequest('/visas/applications');
  if (applicationsResult.ok) {
    const count = applicationsResult.data?.data?.length || 0;
    log.success(`طلبات التأشيرات: ${count}`);
  }
}

async function testCompaniesSystem() {
  log.section('اختبار نظام الشركات (B2B)');

  // الشركات
  const companiesResult = await apiRequest('/companies');
  if (companiesResult.ok) {
    const count = companiesResult.data?.data?.length || companiesResult.data?.length || 0;
    log.success(`الشركات: ${count}`);
    successes.push('جلب الشركات');
  }

  // حجوزات الشركات
  const bookingsResult = await apiRequest('/companies/bookings');
  if (bookingsResult.ok) {
    const count = bookingsResult.data?.data?.length || 0;
    log.success(`حجوزات الشركات: ${count}`);
  }
}

async function testTreasurySystem() {
  log.section('اختبار نظام الخزنة');

  // طرق الدفع
  const methodsResult = await apiRequest('/payment-methods');
  if (methodsResult.ok) {
    const methods = methodsResult.data?.data || [];
    log.success(`طرق الدفع: ${methods.length}`);
    successes.push('جلب طرق الدفع');

    // عرض الأرصدة
    for (const method of methods.slice(0, 5)) {
      log.info(`  ${method.name}: ${method.currentBalance?.toLocaleString() || 0} ج.م`);
    }
  }

  // الأرصدة الإجمالية
  const balancesResult = await apiRequest('/payment-methods/balances');
  if (balancesResult.ok) {
    const data = balancesResult.data?.data || {};
    log.success(`إجمالي الأرصدة: ${data.totalBalance?.toLocaleString() || 0} ج.م`);
  }

  // حركات الحسابات
  const transactionsResult = await apiRequest('/account-transactions');
  if (transactionsResult.ok) {
    const count = transactionsResult.data?.data?.length || 0;
    log.success(`حركات الحسابات: ${count}`);
  }
}

async function testAccountingSystem() {
  log.section('اختبار النظام المحاسبي');

  // كشف شامل
  const comprehensiveResult = await apiRequest('/accounting/comprehensive-statement');
  if (comprehensiveResult.ok) {
    log.success('كشف الحسابات الشامل متاح');
    successes.push('الكشف المحاسبي الشامل');
  }

  // دفتر الأستاذ
  const ledgerResult = await apiRequest('/accounting/general-ledger');
  if (ledgerResult.ok) {
    const count = ledgerResult.data?.data?.entries?.length || 0;
    log.success(`قيود دفتر الأستاذ: ${count}`);
  }

  // التدفق النقدي
  const cashFlowResult = await apiRequest('/accounting/cash-flow');
  if (cashFlowResult.ok) {
    log.success('تقرير التدفق النقدي متاح');
  }
}

async function testFrontendPages() {
  log.section('اختبار صفحات الواجهة الأمامية');

  const pages = [
    { path: '/', name: 'الصفحة الرئيسية' },
    { path: '/login', name: 'تسجيل الدخول' },
    // ملاحظة: باقي الصفحات تحتاج مصادقة، لكن يمكن التحقق من أن الـ Frontend يرد
  ];

  for (const page of pages) {
    await checkFrontendPage(page.path, page.name);
  }

  log.info('ملاحظة: باقي الصفحات تحتاج تسجيل دخول من المتصفح');
}

async function generateReport() {
  log.section('تقرير الاختبار النهائي');

  console.log('\n');
  console.log(`${colors.green}✅ نجح: ${successes.length}${colors.reset}`);
  console.log(`${colors.yellow}⚠️ تحذيرات: ${warnings.length}${colors.reset}`);
  console.log(`${colors.red}❌ أخطاء: ${errors.length}${colors.reset}`);

  if (errors.length > 0) {
    console.log(`\n${colors.red}━━━ الأخطاء ━━━${colors.reset}`);
    errors.forEach((err, i) => console.log(`${colors.red}${i + 1}. ${err}${colors.reset}`));
  }

  if (warnings.length > 0) {
    console.log(`\n${colors.yellow}━━━ التحذيرات ━━━${colors.reset}`);
    warnings.forEach((warn, i) => console.log(`${colors.yellow}${i + 1}. ${warn}${colors.reset}`));
  }

  // حفظ التقرير في ملف
  const report = {
    timestamp: new Date().toISOString(),
    summary: {
      successes: successes.length,
      warnings: warnings.length,
      errors: errors.length,
    },
    details: {
      successes,
      warnings,
      errors,
    },
  };

  const fs = await import('fs');
  fs.writeFileSync('test-report.json', JSON.stringify(report, null, 2), 'utf8');
  log.info('تم حفظ التقرير في: test-report.json');

  // HTML Report
  const htmlReport = `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <title>تقرير اختبار النظام</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, sans-serif; padding: 20px; background: #f5f5f5; }
    .container { max-width: 1000px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    h1 { color: #333; border-bottom: 3px solid #4f46e5; padding-bottom: 10px; }
    .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin: 20px 0; }
    .card { padding: 20px; border-radius: 10px; text-align: center; }
    .success { background: #dcfce7; color: #166534; }
    .warning { background: #fef3c7; color: #92400e; }
    .error { background: #fee2e2; color: #991b1b; }
    .card h2 { font-size: 48px; margin: 0; }
    .card p { margin: 5px 0 0; }
    .section { margin: 30px 0; }
    .section h3 { color: #4f46e5; border-right: 4px solid #4f46e5; padding-right: 10px; }
    ul { list-style: none; padding: 0; }
    li { padding: 8px 15px; margin: 5px 0; border-radius: 5px; }
    .success-item { background: #f0fdf4; border-right: 3px solid #22c55e; }
    .warning-item { background: #fffbeb; border-right: 3px solid #f59e0b; }
    .error-item { background: #fef2f2; border-right: 3px solid #ef4444; }
    .timestamp { color: #666; font-size: 14px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>🔍 تقرير اختبار النظام</h1>
    <p class="timestamp">تاريخ الاختبار: ${new Date().toLocaleString('ar-EG')}</p>
    
    <div class="summary">
      <div class="card success">
        <h2>${successes.length}</h2>
        <p>✅ نجح</p>
      </div>
      <div class="card warning">
        <h2>${warnings.length}</h2>
        <p>⚠️ تحذيرات</p>
      </div>
      <div class="card error">
        <h2>${errors.length}</h2>
        <p>❌ أخطاء</p>
      </div>
    </div>

    ${errors.length > 0 ? `
    <div class="section">
      <h3>❌ الأخطاء</h3>
      <ul>
        ${errors.map(e => `<li class="error-item">${e}</li>`).join('')}
      </ul>
    </div>
    ` : ''}

    ${warnings.length > 0 ? `
    <div class="section">
      <h3>⚠️ التحذيرات</h3>
      <ul>
        ${warnings.map(w => `<li class="warning-item">${w}</li>`).join('')}
      </ul>
    </div>
    ` : ''}

    <div class="section">
      <h3>✅ النجاحات</h3>
      <ul>
        ${successes.map(s => `<li class="success-item">${s}</li>`).join('')}
      </ul>
    </div>
  </div>
</body>
</html>
  `;

  fs.writeFileSync('test-report.html', htmlReport, 'utf8');
  log.info('تم حفظ التقرير HTML في: test-report.html');
}

// ==================== التشغيل ====================

async function runAllTests() {
  console.log(`
${colors.cyan}╔══════════════════════════════════════════════════════════════╗
║                                                                ║
║       🔍  سكربت اختبار شامل لنظام إدارة السياحة  🔍           ║
║                                                                ║
╚══════════════════════════════════════════════════════════════╝${colors.reset}
  `);

  const startTime = Date.now();

  // انتظار السيرفر
  log.info('انتظار تشغيل السيرفرات...');
  await new Promise(resolve => setTimeout(resolve, 3000));

  // تشغيل الاختبارات
  const serverOk = await testServerConnection();
  if (!serverOk) {
    log.error('السيرفرات غير متاحة! تأكد من تشغيل: pnpm run dev');
    return;
  }

  await testAuthentication();
  await testAPIEndpoints();
  await testAccountantTransfersSystem();
  await testBookingsSystem();
  await testFlightsSystem();
  await testPilgrimageSystem();
  await testBusesSystem();
  await testVisasSystem();
  await testCompaniesSystem();
  await testTreasurySystem();
  await testAccountingSystem();
  await testFrontendPages();

  const duration = ((Date.now() - startTime) / 1000).toFixed(2);
  log.info(`مدة الاختبار: ${duration} ثانية`);

  await generateReport();

  console.log(`
${colors.cyan}╔══════════════════════════════════════════════════════════════╗
║                                                                ║
║                    ✅  انتهى الاختبار  ✅                      ║
║                                                                ║
║     افتح test-report.html في المتصفح لعرض التقرير الكامل      ║
║                                                                ║
╚══════════════════════════════════════════════════════════════╝${colors.reset}
  `);
}

runAllTests().catch(console.error);

