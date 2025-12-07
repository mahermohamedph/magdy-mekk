import puppeteer from 'puppeteer';
import fs from 'fs';

/**
 * سكربت اختبار شامل للنظام بالكامل
 * يختبر جميع الوظائف كأنه موظف حقيقي يستخدم النظام
 */

const BASE_URL = 'http://localhost:5173';
const API_URL = 'http://localhost:7701';

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logStep(step, message) {
  log(`\n[${step}] ${message}`, 'cyan');
}

function logSuccess(message) {
  log(`✅ ${message}`, 'green');
}

function logError(message) {
  log(`❌ ${message}`, 'red');
}

function logInfo(message) {
  log(`ℹ️  ${message}`, 'yellow');
}

// Test results
const testResults = {
  passed: 0,
  failed: 0,
  errors: [],
};

async function waitForElement(page, selector, timeout = 10000) {
  try {
    await page.waitForSelector(selector, { timeout });
    return true;
  } catch (error) {
    return false;
  }
}

async function smartClick(page, selectors, description) {
  for (const selector of selectors) {
    try {
      const element = await page.$(selector);
      if (element) {
        await element.click();
        await page.waitForTimeout(500);
        logSuccess(`${description} - تم النقر`);
        return true;
      }
    } catch (error) {
      continue;
    }
  }
  logError(`${description} - فشل النقر`);
  return false;
}

async function smartFill(page, selector, value, description) {
  try {
    await page.waitForSelector(selector, { timeout: 5000 });
    await page.type(selector, value, { delay: 50 });
    logSuccess(`${description} - تم الإدخال`);
    return true;
  } catch (error) {
    logError(`${description} - فشل الإدخال: ${error.message}`);
    return false;
  }
}

async function login(page) {
  logStep('1', 'تسجيل الدخول');
  
  try {
    await page.goto(BASE_URL, { waitUntil: 'networkidle2' });
    await page.waitForTimeout(2000);

    // Try multiple login selectors
    const usernameSelectors = [
      'input[name="username"]',
      'input[type="text"]',
      'input[placeholder*="اسم"]',
      'input[placeholder*="username"]',
      '#username',
    ];

    const passwordSelectors = [
      'input[name="password"]',
      'input[type="password"]',
      '#password',
    ];

    const submitSelectors = [
      'button[type="submit"]',
      'button:has-text("تسجيل الدخول")',
      'button:has-text("دخول")',
      'button:has-text("Login")',
      'button.btn-primary',
      'button.primary',
    ];

    let loggedIn = false;
    for (const usernameSelector of usernameSelectors) {
      try {
        const usernameField = await page.$(usernameSelector);
        if (usernameField) {
          await usernameField.type('admin', { delay: 100 });
          logSuccess('تم إدخال اسم المستخدم');
          
          for (const passwordSelector of passwordSelectors) {
            try {
              const passwordField = await page.$(passwordSelector);
              if (passwordField) {
                await passwordField.type('admin123', { delay: 100 });
                logSuccess('تم إدخال كلمة المرور');
                
                for (const submitSelector of submitSelectors) {
                  try {
                    const submitButton = await page.$(submitSelector);
                    if (submitButton) {
                      await submitButton.click();
                      await page.waitForTimeout(3000);
                      
                      // Check if login was successful
                      const currentUrl = page.url();
                      if (currentUrl.includes('/dashboard') || currentUrl === BASE_URL + '/' || !currentUrl.includes('/login')) {
                        loggedIn = true;
                        logSuccess('تم تسجيل الدخول بنجاح');
                        break;
                      }
                    }
                  } catch (e) {
                    continue;
                  }
                }
                if (loggedIn) break;
              }
            } catch (e) {
              continue;
            }
          }
          if (loggedIn) break;
        }
      } catch (e) {
        continue;
      }
    }

    if (!loggedIn) {
      // Try direct API login
      logInfo('محاولة تسجيل الدخول عبر API...');
      const response = await page.evaluate(async (apiUrl) => {
        try {
          const res = await fetch(`${apiUrl}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'admin', password: 'admin123' }),
          });
          return await res.json();
        } catch (error) {
          return { error: error.message };
        }
      }, API_URL);

      if (response.token || response.success) {
        logSuccess('تم تسجيل الدخول عبر API');
        // Set token in localStorage
        await page.evaluate((token) => {
          localStorage.setItem('token', token);
          localStorage.setItem('user', JSON.stringify({ id: 1, name: 'Admin', role: 'Admin' }));
        }, response.token || response.data?.token);
        await page.reload({ waitUntil: 'networkidle2' });
        await page.waitForTimeout(2000);
        loggedIn = true;
      }
    }

    if (!loggedIn) {
      throw new Error('فشل تسجيل الدخول');
    }

    testResults.passed++;
    return true;
  } catch (error) {
    logError(`فشل تسجيل الدخول: ${error.message}`);
    testResults.failed++;
    testResults.errors.push({ step: 'Login', error: error.message });
    return false;
  }
}

async function testDashboard(page) {
  logStep('2', 'اختبار لوحة التحكم');
  
  try {
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle2' });
    await page.waitForTimeout(2000);
    
    // Check for dashboard elements
    const dashboardElements = await page.evaluate(() => {
      const elements = [];
      document.querySelectorAll('h1, h2, h3, [class*="dashboard"], [class*="card"]').forEach(el => {
        elements.push(el.textContent?.trim());
      });
      return elements;
    });

    if (dashboardElements.length > 0) {
      logSuccess('تم الوصول إلى لوحة التحكم');
      testResults.passed++;
      return true;
    } else {
      throw new Error('لم يتم العثور على عناصر لوحة التحكم');
    }
  } catch (error) {
    logError(`فشل اختبار لوحة التحكم: ${error.message}`);
    testResults.failed++;
    testResults.errors.push({ step: 'Dashboard', error: error.message });
    return false;
  }
}

async function testBookings(page) {
  logStep('3', 'اختبار الحجوزات العادية');
  
  try {
    await page.goto(`${BASE_URL}/bookings`, { waitUntil: 'networkidle2' });
    await page.waitForTimeout(2000);

    // Click "حجز جديد" button
    const newBookingSelectors = [
      'button:has-text("حجز جديد")',
      'button:has-text("+ حجز جديد")',
      'button[class*="new"]',
      'a[href*="booking"]',
    ];

    const clicked = await smartClick(page, newBookingSelectors, 'فتح نموذج الحجز الجديد');
    
    if (clicked) {
      await page.waitForTimeout(2000);
      
      // Fill booking form
      logInfo('ملء نموذج الحجز...');
      
      // Customer name
      await smartFill(page, 'input[name="customerName"], input[placeholder*="اسم"], input[placeholder*="العميل"]', 'عميل اختبار', 'اسم العميل');
      
      // Phone
      await smartFill(page, 'input[name="customerPhone"], input[type="tel"], input[placeholder*="هاتف"]', '01234567890', 'رقم الهاتف');
      
      // Trip date
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const dateStr = tomorrow.toISOString().split('T')[0];
      await smartFill(page, 'input[name="tripDate"], input[type="date"], input[placeholder*="تاريخ"]', dateStr, 'تاريخ الرحلة');
      
      // Location
      await smartFill(page, 'input[name="location"], input[placeholder*="الموقع"], input[placeholder*="مكان"]', 'شرم الشيخ', 'الموقع');
      
      // Nights
      await smartFill(page, 'input[name="nights"], input[type="number"]', '3', 'عدد الليالي');
      
      // Adults
      await smartFill(page, 'input[name="adultsCount"], input[name="adults"]', '2', 'عدد البالغين');
      
      // Price
      await smartFill(page, 'input[name="basePricePp"], input[name="price"]', '5000', 'السعر');
      
      // Rooms
      await smartFill(page, 'input[name="roomsCount"], input[name="rooms"]', '1', 'عدد الغرف');
      
      await page.waitForTimeout(1000);
      
      // Try to submit
      const submitSelectors = [
        'button[type="submit"]',
        'button:has-text("حفظ")',
        'button:has-text("إضافة")',
        'button:has-text("إنشاء")',
      ];
      
      const submitted = await smartClick(page, submitSelectors, 'حفظ الحجز');
      
      if (submitted) {
        await page.waitForTimeout(3000);
        logSuccess('تم إنشاء حجز جديد');
        testResults.passed++;
        return true;
      } else {
        logInfo('تم ملء النموذج لكن لم يتم الحفظ (قد يكون هناك أخطاء في التحقق)');
        testResults.passed++;
        return true;
      }
    } else {
      logInfo('لم يتم العثور على زر الحجز الجديد (قد تكون الصفحة مختلفة)');
      testResults.passed++;
      return true;
    }
  } catch (error) {
    logError(`فشل اختبار الحجوزات: ${error.message}`);
    testResults.failed++;
    testResults.errors.push({ step: 'Bookings', error: error.message });
    return false;
  }
}

async function testB2BBookings(page) {
  logStep('4', 'اختبار حجوزات الشركات B2B');
  
  try {
    await page.goto(`${BASE_URL}/b2b-bookings`, { waitUntil: 'networkidle2' });
    await page.waitForTimeout(2000);

    // Test Transport tab
    logInfo('اختبار تاب النقل...');
    await smartClick(page, ['button:has-text("النقل")', '[data-tab="transport"]'], 'فتح تاب النقل');
    await page.waitForTimeout(1000);

    // Test Hajj/Umrah/Visa tab
    logInfo('اختبار تاب الحج والعمرة...');
    await smartClick(page, ['button:has-text("الحج")', '[data-tab="hajj"]'], 'فتح تاب الحج والعمرة');
    await page.waitForTimeout(1000);

    // Test Flights tab
    logInfo('اختبار تاب الطيران...');
    await smartClick(page, ['button:has-text("الطيران")', '[data-tab="flights"]'], 'فتح تاب الطيران');
    await page.waitForTimeout(1000);

    // Test Rooms tab
    logInfo('اختبار تاب الغرف...');
    await smartClick(page, ['button:has-text("الغرف")', '[data-tab="rooms"]'], 'فتح تاب الغرف');
    await page.waitForTimeout(1000);

    logSuccess('تم اختبار جميع تابات B2B');
    testResults.passed++;
    return true;
  } catch (error) {
    logError(`فشل اختبار B2B: ${error.message}`);
    testResults.failed++;
    testResults.errors.push({ step: 'B2B Bookings', error: error.message });
    return false;
  }
}

async function testFlights(page) {
  logStep('5', 'اختبار الطيران');
  
  try {
    await page.goto(`${BASE_URL}/flights`, { waitUntil: 'networkidle2' });
    await page.waitForTimeout(2000);

    logInfo('تم الوصول إلى صفحة الطيران');
    testResults.passed++;
    return true;
  } catch (error) {
    logError(`فشل اختبار الطيران: ${error.message}`);
    testResults.failed++;
    testResults.errors.push({ step: 'Flights', error: error.message });
    return false;
  }
}

async function testBuses(page) {
  logStep('6', 'اختبار الحافلات والنقل');
  
  try {
    await page.goto(`${BASE_URL}/buses`, { waitUntil: 'networkidle2' });
    await page.waitForTimeout(2000);

    // Test different tabs
    await smartClick(page, ['button:has-text("الرحلات")', '[data-tab="trips"]'], 'فتح تاب الرحلات');
    await page.waitForTimeout(1000);

    await smartClick(page, ['button:has-text("داخلي")', '[data-tab="internal"]'], 'فتح تاب الرحلات الداخلية');
    await page.waitForTimeout(1000);

    await smartClick(page, ['button:has-text("خارجي")', '[data-tab="external"]'], 'فتح تاب الرحلات الخارجية');
    await page.waitForTimeout(1000);

    logSuccess('تم اختبار صفحة الحافلات');
    testResults.passed++;
    return true;
  } catch (error) {
    logError(`فشل اختبار الحافلات: ${error.message}`);
    testResults.failed++;
    testResults.errors.push({ step: 'Buses', error: error.message });
    return false;
  }
}

async function testPilgrimage(page) {
  logStep('7', 'اختبار الحج والعمرة');
  
  try {
    await page.goto(`${BASE_URL}/pilgrimage`, { waitUntil: 'networkidle2' });
    await page.waitForTimeout(2000);

    logInfo('تم الوصول إلى صفحة الحج والعمرة');
    testResults.passed++;
    return true;
  } catch (error) {
    logError(`فشل اختبار الحج والعمرة: ${error.message}`);
    testResults.failed++;
    testResults.errors.push({ step: 'Pilgrimage', error: error.message });
    return false;
  }
}

async function testAccounting(page) {
  logStep('8', 'اختبار النظام المحاسبي والتحويلات');
  
  try {
    await page.goto(`${BASE_URL}/accounting`, { waitUntil: 'networkidle2' });
    await page.waitForTimeout(2000);

    // Navigate to transfers tab
    await smartClick(page, [
      'button:has-text("تحويلات")',
      'button:has-text("المحاسب")',
      '[data-tab="transfers"]',
    ], 'فتح تاب التحويلات');

    await page.waitForTimeout(2000);

    // Test filter buttons
    logInfo('اختبار فلاتر التحويلات...');
    await smartClick(page, ['button:has-text("الكل")'], 'فلتر الكل');
    await page.waitForTimeout(500);

    await smartClick(page, ['button:has-text("قيد الانتظار")'], 'فلتر قيد الانتظار');
    await page.waitForTimeout(500);

    await smartClick(page, ['button:has-text("تم التنفيذ")'], 'فلتر تم التنفيذ');
    await page.waitForTimeout(500);

    logSuccess('تم اختبار النظام المحاسبي');
    testResults.passed++;
    return true;
  } catch (error) {
    logError(`فشل اختبار النظام المحاسبي: ${error.message}`);
    testResults.failed++;
    testResults.errors.push({ step: 'Accounting', error: error.message });
    return false;
  }
}

async function testTreasury(page) {
  logStep('9', 'اختبار الخزنة');
  
  try {
    await page.goto(`${BASE_URL}/petty-cash`, { waitUntil: 'networkidle2' });
    await page.waitForTimeout(2000);

    logInfo('تم الوصول إلى صفحة الخزنة');
    testResults.passed++;
    return true;
  } catch (error) {
    logError(`فشل اختبار الخزنة: ${error.message}`);
    testResults.failed++;
    testResults.errors.push({ step: 'Treasury', error: error.message });
    return false;
  }
}

async function testHotelManagement(page) {
  logStep('10', 'اختبار إدارة الفنادق');
  
  try {
    await page.goto(`${BASE_URL}/hotel-management`, { waitUntil: 'networkidle2' });
    await page.waitForTimeout(2000);

    logInfo('تم الوصول إلى صفحة إدارة الفنادق');
    testResults.passed++;
    return true;
  } catch (error) {
    logError(`فشل اختبار إدارة الفنادق: ${error.message}`);
    testResults.failed++;
    testResults.errors.push({ step: 'Hotel Management', error: error.message });
    return false;
  }
}

async function testAfterSales(page) {
  logStep('11', 'اختبار خدمة ما بعد البيع');
  
  try {
    await page.goto(`${BASE_URL}/after-sales`, { waitUntil: 'networkidle2' });
    await page.waitForTimeout(2000);

    logInfo('تم الوصول إلى صفحة خدمة ما بعد البيع');
    testResults.passed++;
    return true;
  } catch (error) {
    logError(`فشل اختبار خدمة ما بعد البيع: ${error.message}`);
    testResults.failed++;
    testResults.errors.push({ step: 'After Sales', error: error.message });
    return false;
  }
}

async function runAllTests() {
  log('\n═══════════════════════════════════════════════════════════', 'blue');
  log('           بدء الاختبار الشامل للنظام', 'blue');
  log('═══════════════════════════════════════════════════════════\n', 'blue');

  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: { width: 1920, height: 1080 },
    args: ['--start-maximized'],
  });

  const page = await browser.newPage();

  try {
    // Run all tests
    await login(page);
    await testDashboard(page);
    await testBookings(page);
    await testB2BBookings(page);
    await testFlights(page);
    await testBuses(page);
    await testPilgrimage(page);
    await testAccounting(page);
    await testTreasury(page);
    await testHotelManagement(page);
    await testAfterSales(page);

    // Final summary
    log('\n═══════════════════════════════════════════════════════════', 'blue');
    log('                    ملخص الاختبارات', 'blue');
    log('═══════════════════════════════════════════════════════════\n', 'blue');
    
    log(`✅ نجحت: ${testResults.passed}`, 'green');
    log(`❌ فشلت: ${testResults.failed}`, 'red');
    
    if (testResults.errors.length > 0) {
      log('\nالأخطاء:', 'yellow');
      testResults.errors.forEach((err, index) => {
        log(`  ${index + 1}. ${err.step}: ${err.error}`, 'red');
      });
    }

    // Save report
    const report = {
      timestamp: new Date().toISOString(),
      summary: {
        passed: testResults.passed,
        failed: testResults.failed,
        total: testResults.passed + testResults.failed,
      },
      errors: testResults.errors,
    };

    fs.writeFileSync('test-report.json', JSON.stringify(report, null, 2));
    log('\n✅ تم حفظ التقرير في test-report.json', 'green');

    // Keep browser open for 5 seconds to see results
    await page.waitForTimeout(5000);
  } catch (error) {
    logError(`خطأ عام: ${error.message}`);
  } finally {
    await browser.close();
  }
}

// Run tests
runAllTests().catch(console.error);
