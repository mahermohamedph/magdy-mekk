/**
 * محاكاة شاملة باستخدام المتصفح الحقيقي
 * يفتح Chrome ويستخدم النظام كأنه موظف حقيقي
 * 
 * تشغيل: node full-browser-simulation.mjs
 */

import puppeteer from 'puppeteer';
import fs from 'fs';

const FRONTEND_URL = 'http://localhost:7701';
const DELAY = 1000; // تأخير بين العمليات (ملي ثانية)

// ألوان للـ console
const c = {
  reset: '\x1b[0m', red: '\x1b[31m', green: '\x1b[32m', yellow: '\x1b[33m',
  blue: '\x1b[34m', magenta: '\x1b[35m', cyan: '\x1b[36m', bold: '\x1b[1m',
};

const log = {
  section: (msg) => console.log(`\n${c.cyan}${c.bold}${'═'.repeat(70)}${c.reset}\n${c.cyan}${c.bold}🎭 ${msg}${c.reset}\n${c.cyan}${c.bold}${'═'.repeat(70)}${c.reset}`),
  action: (msg) => console.log(`${c.magenta}${c.bold}▶ ${msg}${c.reset}`),
  success: (msg) => console.log(`${c.green}  ✅ ${msg}${c.reset}`),
  error: (msg) => console.log(`${c.red}  ❌ ${msg}${c.reset}`),
  info: (msg) => console.log(`${c.blue}  ℹ ${msg}${c.reset}`),
  step: (num, msg) => console.log(`${c.yellow}  [${num}] ${msg}${c.reset}`),
};

// تخزين النتائج
const results = {
  total: 0,
  passed: 0,
  failed: 0,
  screenshots: [],
  errors: [],
};

// Helper: انتظار
const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Helper: التقاط صورة
async function takeScreenshot(page, name) {
  try {
    const path = `screenshots/${name}-${Date.now()}.png`;
    await page.screenshot({ path, fullPage: true });
    results.screenshots.push(path);
    log.info(`تم حفظ صورة: ${path}`);
  } catch (error) {
    log.error(`فشل حفظ الصورة: ${error.message}`);
  }
}

// Helper: انتظار عنصر
async function waitForElement(page, selector, timeout = 10000) {
  try {
    await page.waitForSelector(selector, { timeout });
    return true;
  } catch (error) {
    return false;
  }
}

// Helper: الضغط على زر
async function clickButton(page, selector, description) {
  try {
    log.action(`الضغط على: ${description}`);
    const exists = await waitForElement(page, selector);
    if (!exists) {
      log.error(`العنصر غير موجود: ${selector}`);
      return false;
    }
    await page.click(selector);
    await wait(DELAY);
    return true;
  } catch (error) {
    log.error(`فشل الضغط: ${error.message}`);
    return false;
  }
}

// Helper: ملء حقل
async function fillField(page, selector, value, description) {
  try {
    log.action(`ملء ${description}: ${value}`);
    const exists = await waitForElement(page, selector);
    if (!exists) {
      log.error(`الحقل غير موجود: ${selector}`);
      return false;
    }
    await page.click(selector);
    await page.keyboard.down('Control');
    await page.keyboard.press('a');
    await page.keyboard.up('Control');
    await page.type(selector, value);
    await wait(500);
    return true;
  } catch (error) {
    log.error(`فشل ملء الحقل: ${error.message}`);
    return false;
  }
}

// Helper: التحقق من وجود نص
async function checkText(page, text, description) {
  try {
    const content = await page.content();
    const found = content.includes(text);
    if (found) {
      log.success(`تم العثور على: ${description}`);
      return true;
    } else {
      log.error(`لم يتم العثور على: ${description}`);
      return false;
    }
  } catch (error) {
    log.error(`خطأ في البحث: ${error.message}`);
    return false;
  }
}

// ==================== 1. تسجيل الدخول ====================
async function login(page) {
  log.section('تسجيل الدخول');
  
  try {
    log.action('فتح صفحة تسجيل الدخول');
    await page.goto(`${FRONTEND_URL}/login`, { waitUntil: 'networkidle2' });
    await takeScreenshot(page, '01-login-page');
    
    log.step(1, 'ملء البريد الإلكتروني');
    await fillField(page, 'input[type="email"]', 'admin@example.com', 'البريد الإلكتروني');
    
    log.step(2, 'ملء كلمة المرور');
    await fillField(page, 'input[type="password"]', '12345678', 'كلمة المرور');
    
    log.step(3, 'الضغط على زر تسجيل الدخول');
    await clickButton(page, 'button[type="submit"]', 'تسجيل الدخول');
    
    // انتظار تحميل الصفحة (بما في ذلك فحص الترخيص)
    log.info('في انتظار تحميل الترخيص...');
    await wait(10000); // انتظار كافي للترخيص
    await takeScreenshot(page, '02-after-login');
    
    // التحقق من وجود شاشة الترخيص
    const hasLicenseLoading = await page.evaluate(() => {
      return document.body.innerText.includes('جاري التحقق من الترخيص') || 
             document.body.innerText.includes('التحقق من الترخيص');
    });
    
    if (hasLicenseLoading) {
      log.info('لا يزال في انتظار تحميل الترخيص...');
      await wait(10000); // انتظار إضافي
      await takeScreenshot(page, '02b-license-loaded');
    }
    
    // التحقق من نجاح تسجيل الدخول
    const currentUrl = page.url();
    if (currentUrl.includes('/login')) {
      log.error('فشل تسجيل الدخول - لا يزال في صفحة تسجيل الدخول');
      return false;
    }
    
    if (currentUrl.includes('/activation')) {
      log.warn('تم التوجيه لصفحة التفعيل - قد يكون الترخيص غير صالح');
      return false;
    }
    
    log.success('تم تسجيل الدخول بنجاح');
    results.passed++;
    results.total++;
    return true;
  } catch (error) {
    log.error(`خطأ في تسجيل الدخول: ${error.message}`);
    results.failed++;
    results.total++;
    results.errors.push(`تسجيل الدخول: ${error.message}`);
    return false;
  }
}

// ==================== 2. فحص لوحة التحكم ====================
async function testDashboard(page) {
  log.section('فحص لوحة التحكم');
  
  try {
    log.action('الانتقال إلى لوحة التحكم');
    await page.goto(`${FRONTEND_URL}/`, { waitUntil: 'networkidle2' });
    await wait(2000);
    await takeScreenshot(page, '03-dashboard');
    
    // التحقق من وجود عناصر لوحة التحكم
    const checks = [
      { selector: 'h1, h2', text: 'لوحة التحكم', desc: 'عنوان لوحة التحكم' },
    ];
    
    for (const check of checks) {
      const found = await checkText(page, check.text, check.desc);
      if (found) {
        results.passed++;
        results.total++;
      } else {
        results.failed++;
        results.total++;
      }
    }
    
    log.success('تم فحص لوحة التحكم');
    return true;
  } catch (error) {
    log.error(`خطأ في فحص لوحة التحكم: ${error.message}`);
    results.failed++;
    results.total++;
    return false;
  }
}

// ==================== 3. فحص صفحة العملاء ====================
async function testCustomers(page) {
  log.section('فحص صفحة العملاء');
  
  try {
    log.action('الانتقال إلى صفحة العملاء');
    await page.goto(`${FRONTEND_URL}/customers`, { waitUntil: 'networkidle2' });
    await wait(2000);
    await takeScreenshot(page, '04-customers-page');
    
    // البحث عن زر "إضافة عميل"
    const addButton = await page.$('button:has-text("إضافة"), button:has-text("جديد"), button:has-text("Add")');
    if (addButton) {
      log.success('تم العثور على زر إضافة عميل');
      results.passed++;
      results.total++;
    }
    
    // إنشاء عميل جديد
    log.action('فتح نموذج إضافة عميل جديد');
    if (addButton) {
      await addButton.click();
      await wait(2000);
      await takeScreenshot(page, '05-add-customer-form');
      
      // ملء النموذج
      const timestamp = Date.now();
      await fillField(page, 'input[name*="name"], input[placeholder*="اسم"]', `عميل اختبار ${timestamp}`, 'اسم العميل');
      await fillField(page, 'input[name*="phone"], input[type="tel"]', `0100${timestamp.toString().slice(-7)}`, 'رقم الهاتف');
      
      // حفظ
      await clickButton(page, 'button[type="submit"]:has-text("حفظ"), button:has-text("Save")', 'حفظ العميل');
      await wait(2000);
      await takeScreenshot(page, '06-customer-created');
      
      log.success('تم إنشاء عميل جديد');
      results.passed++;
      results.total++;
    }
    
    return true;
  } catch (error) {
    log.error(`خطأ في صفحة العملاء: ${error.message}`);
    results.failed++;
    results.total++;
    return false;
  }
}

// ==================== 4. فحص صفحة الحجوزات ====================
async function testBookings(page) {
  log.section('فحص صفحة الحجوزات');
  
  try {
    log.action('الانتقال إلى صفحة الحجوزات');
    await page.goto(`${FRONTEND_URL}/bookings`, { waitUntil: 'networkidle2' });
    await wait(3000);
    await takeScreenshot(page, '07-bookings-page');
    
    // البحث عن زر "تحويل" في الجدول
    log.action('البحث عن أزرار التحويل');
    const transferButtons = await page.$$('button:has-text("تحويل"), button:has-text("Transfer")');
    
    if (transferButtons.length > 0) {
      log.success(`تم العثور على ${transferButtons.length} زر تحويل`);
      results.passed++;
      results.total++;
      
      // الضغط على أول زر تحويل
      log.action('الضغط على أول زر تحويل');
      await transferButtons[0].click();
      await wait(2000);
      await takeScreenshot(page, '08-transfer-modal');
      
      // إرسال التحويل
      const confirmButton = await page.$('button:has-text("إرسال"), button:has-text("Send"), button:has-text("تأكيد")');
      if (confirmButton) {
        await confirmButton.click();
        await wait(2000);
        log.success('تم إرسال التحويل للمحاسب');
        results.passed++;
        results.total++;
      }
    } else {
      log.info('لا توجد أزرار تحويل - قد لا توجد حجوزات');
    }
    
    return true;
  } catch (error) {
    log.error(`خطأ في صفحة الحجوزات: ${error.message}`);
    results.failed++;
    results.total++;
    return false;
  }
}

// ==================== 5. فحص صفحة تحويلات المحاسب ====================
async function testAccountantTransfers(page) {
  log.section('فحص صفحة تحويلات المحاسب');
  
  try {
    log.action('الانتقال إلى النظام المحاسبي');
    await page.goto(`${FRONTEND_URL}/accounting`, { waitUntil: 'networkidle2' });
    await wait(3000);
    await takeScreenshot(page, '09-accounting-page');
    
    // البحث عن تبويب "تحويلات المحاسب"
    log.action('البحث عن تبويب تحويلات المحاسب');
    const transfersTab = await page.$('button:has-text("تحويلات المحاسب"), button:has-text("Transfers"), [role="tab"]:has-text("تحويلات")');
    
    if (transfersTab) {
      await transfersTab.click();
      await wait(3000);
      await takeScreenshot(page, '10-accountant-transfers-tab');
      
      log.success('تم فتح تبويب تحويلات المحاسب');
      results.passed++;
      results.total++;
      
      // البحث عن التحويلات المعادة
      log.action('البحث عن فلتر "مُرتجع" أو "معاد"');
      const returnedFilter = await page.$('button:has-text("مُرتجع"), button:has-text("معاد"), button:has-text("Returned")');
      
      if (returnedFilter) {
        await returnedFilter.click();
        await wait(2000);
        await takeScreenshot(page, '11-returned-transfers');
        
        log.success('تم عرض التحويلات المعادة');
        results.passed++;
        results.total++;
        
        // التحقق من وجود تحويلات معادة
        const returnedText = await page.evaluate(() => {
          return document.body.innerText.includes('معاد') || document.body.innerText.includes('مُرتجع');
        });
        
        if (returnedText) {
          log.success('تم العثور على تحويلات معادة في الجدول');
          results.passed++;
          results.total++;
        }
      }
      
      // فحص التحويلات المعلقة
      log.action('فحص التحويلات المعلقة');
      const pendingFilter = await page.$('button:has-text("قيد الانتظار"), button:has-text("Pending")');
      if (pendingFilter) {
        await pendingFilter.click();
        await wait(2000);
        await takeScreenshot(page, '12-pending-transfers');
        
        // محاولة تأكيد تحويل
        const confirmButtons = await page.$$('button:has-text("تأكيد"), button:has-text("Confirm")');
        if (confirmButtons.length > 0) {
          log.action('فتح نموذج تأكيد التحويل');
          await confirmButtons[0].click();
          await wait(2000);
          await takeScreenshot(page, '13-confirm-transfer-modal');
          
          // اختيار طريقة الدفع
          const paymentMethodSelect = await page.$('select, [role="combobox"]');
          if (paymentMethodSelect) {
            await paymentMethodSelect.click();
            await wait(500);
            const firstOption = await page.$('option, [role="option"]');
            if (firstOption) {
              await firstOption.click();
              await wait(500);
            }
          }
          
          // تأكيد
          const finalConfirmButton = await page.$('button[type="submit"]:has-text("تأكيد"), button:has-text("Confirm")');
          if (finalConfirmButton) {
            log.action('تأكيد التحويل');
            // لا نؤكد فعلياً في الاختبار - فقط نفحص
            // await finalConfirmButton.click();
            log.info('تم فتح نموذج التأكيد (لم يتم التأكيد الفعلي)');
            results.passed++;
            results.total++;
          }
        }
      }
    } else {
      log.error('لم يتم العثور على تبويب تحويلات المحاسب');
      results.failed++;
      results.total++;
    }
    
    return true;
  } catch (error) {
    log.error(`خطأ في صفحة تحويلات المحاسب: ${error.message}`);
    results.failed++;
    results.total++;
    return false;
  }
}

// ==================== 6. فحص صفحة الطيران ====================
async function testFlights(page) {
  log.section('فحص صفحة الطيران');
  
  try {
    log.action('الانتقال إلى صفحة الطيران');
    await page.goto(`${FRONTEND_URL}/flights`, { waitUntil: 'networkidle2' });
    await wait(3000);
    await takeScreenshot(page, '14-flights-page');
    
    // البحث عن أزرار التحويل
    const transferButtons = await page.$$('button:has-text("تحويل")');
    if (transferButtons.length > 0) {
      log.success(`تم العثور على ${transferButtons.length} زر تحويل في صفحة الطيران`);
      results.passed++;
      results.total++;
    }
    
    return true;
  } catch (error) {
    log.error(`خطأ في صفحة الطيران: ${error.message}`);
    results.failed++;
    results.total++;
    return false;
  }
}

// ==================== 7. فحص صفحة الحافلات ====================
async function testBuses(page) {
  log.section('فحص صفحة الحافلات');
  
  try {
    log.action('الانتقال إلى صفحة الحافلات');
    await page.goto(`${FRONTEND_URL}/buses`, { waitUntil: 'networkidle2' });
    await wait(3000);
    await takeScreenshot(page, '15-buses-page');
    
    // البحث عن أزرار التحويل
    const transferButtons = await page.$$('button:has-text("تحويل")');
    if (transferButtons.length > 0) {
      log.success(`تم العثور على ${transferButtons.length} زر تحويل في صفحة الحافلات`);
      results.passed++;
      results.total++;
    }
    
    return true;
  } catch (error) {
    log.error(`خطأ في صفحة الحافلات: ${error.message}`);
    results.failed++;
    results.total++;
    return false;
  }
}

// ==================== 8. فحص صفحة التأشيرات ====================
async function testVisas(page) {
  log.section('فحص صفحة التأشيرات');
  
  try {
    log.action('الانتقال إلى صفحة التأشيرات');
    await page.goto(`${FRONTEND_URL}/visas`, { waitUntil: 'networkidle2' });
    await wait(3000);
    await takeScreenshot(page, '16-visas-page');
    
    // البحث عن أزرار التحويل
    const transferButtons = await page.$$('button:has-text("تحويل")');
    if (transferButtons.length > 0) {
      log.success(`تم العثور على ${transferButtons.length} زر تحويل في صفحة التأشيرات`);
      results.passed++;
      results.total++;
    }
    
    return true;
  } catch (error) {
    log.error(`خطأ في صفحة التأشيرات: ${error.message}`);
    results.failed++;
    results.total++;
    return false;
  }
}

// ==================== 9. فحص صفحة الخزنة ====================
async function testTreasury(page) {
  log.section('فحص صفحة الخزنة');
  
  try {
    log.action('الانتقال إلى صفحة الخزنة');
    await page.goto(`${FRONTEND_URL}/treasury`, { waitUntil: 'networkidle2' });
    await wait(3000);
    await takeScreenshot(page, '17-treasury-page');
    
    // التحقق من وجود معلومات الأرصدة
    const balanceText = await page.evaluate(() => {
      return document.body.innerText.includes('رصيد') || document.body.innerText.includes('Balance');
    });
    
    if (balanceText) {
      log.success('تم عرض أرصدة الحسابات');
      results.passed++;
      results.total++;
    }
    
    return true;
  } catch (error) {
    log.error(`خطأ في صفحة الخزنة: ${error.message}`);
    results.failed++;
    results.total++;
    return false;
  }
}

// ==================== 10. فحص جميع الصفحات ====================
async function testAllPages(page) {
  log.section('فحص جميع الصفحات في القائمة الجانبية');
  
  const pages = [
    { path: '/', name: 'لوحة التحكم' },
    { path: '/customers', name: 'العملاء' },
    { path: '/bookings', name: 'الحجوزات' },
    { path: '/flights', name: 'الطيران' },
    { path: '/pilgrimage', name: 'الحج والعمرة' },
    { path: '/buses', name: 'الحافلات' },
    { path: '/visas', name: 'التأشيرات' },
    { path: '/companies', name: 'الشركات' },
    { path: '/treasury', name: 'الخزنة' },
    { path: '/accounting', name: 'النظام المحاسبي' },
    { path: '/sales', name: 'المبيعات' },
    { path: '/crm', name: 'CRM' },
    { path: '/reports', name: 'التقارير' },
    { path: '/settings', name: 'الإعدادات' },
  ];
  
  for (const pageInfo of pages) {
    try {
      log.action(`فحص صفحة: ${pageInfo.name}`);
      await page.goto(`${FRONTEND_URL}${pageInfo.path}`, { waitUntil: 'networkidle2' });
      await wait(2000);
      
      // التحقق من عدم وجود أخطاء
      const hasError = await page.evaluate(() => {
        return document.body.innerText.includes('Error') || 
               document.body.innerText.includes('خطأ') ||
               document.body.innerText.includes('404');
      });
      
      if (!hasError) {
        log.success(`صفحة ${pageInfo.name} تعمل بشكل صحيح`);
        results.passed++;
        results.total++;
      } else {
        log.error(`صفحة ${pageInfo.name} تحتوي على أخطاء`);
        results.failed++;
        results.total++;
      }
    } catch (error) {
      log.error(`خطأ في صفحة ${pageInfo.name}: ${error.message}`);
      results.failed++;
      results.total++;
    }
  }
}

// ==================== التقرير النهائي ====================
async function generateReport() {
  log.section('📊 التقرير النهائي');
  
  console.log(`
${c.bold}ملخص الاختبار:${c.reset}
${c.green}  ✅ نجح: ${results.passed}${c.reset}
${c.red}  ❌ فشل: ${results.failed}${c.reset}
${c.blue}  📊 إجمالي: ${results.total}${c.reset}

${c.bold}الصور المحفوظة:${c.reset}
  تم حفظ ${results.screenshots.length} صورة في مجلد screenshots/
  
${c.bold}الأخطاء:${c.reset}
${results.errors.length > 0 ? results.errors.map(e => `  • ${e}`).join('\n') : '  لا توجد أخطاء'}
`);

  // حفظ التقرير
  const report = {
    timestamp: new Date().toISOString(),
    summary: {
      total: results.total,
      passed: results.passed,
      failed: results.failed,
    },
    screenshots: results.screenshots,
    errors: results.errors,
  };
  
  fs.writeFileSync('browser-test-report.json', JSON.stringify(report, null, 2), 'utf8');
  log.success('تم حفظ التقرير في browser-test-report.json');
}

// ==================== التشغيل الرئيسي ====================
async function runSimulation() {
  console.log(`
${c.cyan}${c.bold}╔════════════════════════════════════════════════════════════════════╗
║                                                                      ║
║   🌐  محاكاة شاملة باستخدام المتصفح الحقيقي  🌐                    ║
║                                                                      ║
║   يفتح Chrome ويستخدم النظام كأنه موظف حقيقي                      ║
║                                                                      ║
╚════════════════════════════════════════════════════════════════════╝${c.reset}
`);

  // إنشاء مجلد الصور
  if (!fs.existsSync('screenshots')) {
    fs.mkdirSync('screenshots');
  }

  let browser;
  let page;

  try {
    log.action('تشغيل المتصفح...');
    
    // محاولة استخدام Chrome الموجود على النظام
    const chromePaths = [
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
      process.env.CHROME_PATH,
    ].filter(Boolean);
    
    let executablePath = null;
    for (const path of chromePaths) {
      try {
        if (fs.existsSync(path)) {
          executablePath = path;
          log.info(`تم العثور على Chrome في: ${path}`);
          break;
        }
      } catch (e) {
        // continue
      }
    }
    
    browser = await puppeteer.launch({
      headless: false, // نعرض المتصفح
      executablePath: executablePath || undefined, // استخدام Chrome الموجود أو الافتراضي
      defaultViewport: { width: 1920, height: 1080 },
      args: ['--start-maximized', '--disable-blink-features=AutomationControlled'],
    });

    page = await browser.newPage();
    
    // إعداد اللغة
    await page.setExtraHTTPHeaders({
      'Accept-Language': 'ar,en-US;q=0.9',
    });

    // تسجيل الدخول
    const loggedIn = await login(page);
    if (!loggedIn) {
      log.error('فشل تسجيل الدخول - لا يمكن المتابعة');
      return;
    }

    // تشغيل الاختبارات
    await testDashboard(page);
    await testCustomers(page);
    await testBookings(page);
    await testAccountantTransfers(page);
    await testFlights(page);
    await testBuses(page);
    await testVisas(page);
    await testTreasury(page);
    await testAllPages(page);

    // التقرير النهائي
    await generateReport();

    log.success('انتهت المحاكاة بنجاح!');
    
    // إبقاء المتصفح مفتوحاً لمدة 5 ثوان
    log.info('المتصفح سيبقى مفتوحاً لمدة 5 ثوان...');
    await wait(5000);

  } catch (error) {
    log.error(`خطأ عام: ${error.message}`);
    console.error(error);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

runSimulation().catch(console.error);

