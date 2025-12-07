/**
 * اختبار مباشر باستخدام DOM - تفاعل ذكي مع الصفحة
 * يعمل كأنه مستخدم حقيقي
 */

import puppeteer from 'puppeteer';
import fs from 'fs';

const FRONTEND_URL = 'http://localhost:7701';

const log = {
  info: (msg) => console.log(`\x1b[36mℹ ${msg}\x1b[0m`),
  success: (msg) => console.log(`\x1b[32m✅ ${msg}\x1b[0m`),
  error: (msg) => console.log(`\x1b[31m❌ ${msg}\x1b[0m`),
  action: (msg) => console.log(`\x1b[33m▶ ${msg}\x1b[0m`),
};

// دالة ذكية للبحث عن العناصر في DOM
async function findElement(page, selectors, description) {
  for (const selector of selectors) {
    try {
      const element = await page.$(selector);
      if (element) {
        const isVisible = await page.evaluate((el) => {
          const style = window.getComputedStyle(el);
          return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
        }, element);
        
        if (isVisible) {
          log.success(`تم العثور على: ${description} (${selector})`);
          return element;
        }
      }
    } catch (e) {
      continue;
    }
  }
  
  // محاولة البحث باستخدام JavaScript مباشرة
  const found = await page.evaluate((desc) => {
    // البحث في جميع العناصر
    const allElements = Array.from(document.querySelectorAll('*'));
    
    for (const el of allElements) {
      const text = el.textContent || el.innerText || '';
      const placeholder = el.placeholder || '';
      const name = el.name || '';
      const id = el.id || '';
      const className = el.className || '';
      
      // البحث الذكي
      if (
        (desc.includes('اسم') && (placeholder.includes('اسم') || name.includes('name') || text.includes('اسم'))) ||
        (desc.includes('هاتف') && (placeholder.includes('هاتف') || name.includes('phone') || placeholder.includes('phone'))) ||
        (desc.includes('وجهة') && (placeholder.includes('وجهة') || name.includes('location'))) ||
        (desc.includes('تاريخ') && (el.type === 'date' || name.includes('date'))) ||
        (desc.includes('حفظ') && (text.includes('حفظ') || text.includes('إنشاء') || text.includes('Save'))) ||
        (desc.includes('تسجيل') && (text.includes('تسجيل') || text.includes('دخول') || text.includes('Login')))
      ) {
        if (el.offsetParent !== null) { // عنصر مرئي
          return { found: true, tag: el.tagName, type: el.type, name: el.name };
        }
      }
    }
    return { found: false };
  }, description);
  
  if (found.found) {
    log.info(`تم العثور على عنصر مشابه: ${description}`);
  }
  
  return null;
}

// ملء حقل ذكي
async function smartFill(page, description, value) {
  log.action(`ملء ${description}: ${value}`);
  
  const selectors = [
    `input[name*="${description}"]`,
    `input[placeholder*="${description}"]`,
    `input[type="text"]`,
    `input[type="tel"]`,
    `input[type="date"]`,
    `input[type="number"]`,
    `textarea[name*="${description}"]`,
  ];
  
  const element = await findElement(page, selectors, description);
  
  if (!element) {
    // محاولة استخدام JavaScript مباشرة
    const filled = await page.evaluate((desc, val) => {
      const inputs = Array.from(document.querySelectorAll('input, textarea'));
      
      for (const input of inputs) {
        const placeholder = (input.placeholder || '').toLowerCase();
        const name = (input.name || '').toLowerCase();
        const id = (input.id || '').toLowerCase();
        
        if (
          (desc.includes('اسم') && (placeholder.includes('اسم') || name.includes('name'))) ||
          (desc.includes('هاتف') && (placeholder.includes('هاتف') || name.includes('phone'))) ||
          (desc.includes('وجهة') && (placeholder.includes('وجهة') || name.includes('location'))) ||
          (desc.includes('تاريخ') && input.type === 'date') ||
          (desc.includes('ليالي') && (placeholder.includes('ليالي') || name.includes('nights'))) ||
          (desc.includes('بالغين') && (placeholder.includes('بالغين') || name.includes('adults'))) ||
          (desc.includes('سعر') && (placeholder.includes('سعر') || name.includes('price'))) ||
          (desc.includes('مدفوع') && (placeholder.includes('مدفوع') || name.includes('paid')))
        ) {
          input.focus();
          input.select();
          input.value = val;
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        }
      }
      return false;
    }, description, value);
    
    if (filled) {
      log.success(`تم ملء ${description} باستخدام JavaScript`);
      await page.waitForTimeout(500);
      return true;
    } else {
      log.error(`فشل ملء ${description}`);
      return false;
    }
  }
  
  try {
    await element.click();
    await page.waitForTimeout(200);
    await element.focus();
    await page.keyboard.down('Control');
    await page.keyboard.press('a');
    await page.keyboard.up('Control');
    await page.type(await element.asElement().evaluateHandle(el => el), value, { delay: 50 });
    await page.waitForTimeout(300);
    log.success(`تم ملء ${description}`);
    return true;
  } catch (error) {
    log.error(`خطأ في ملء ${description}: ${error.message}`);
    return false;
  }
}

// الضغط على زر ذكي
async function smartClick(page, description) {
  log.action(`الضغط على: ${description}`);
  
  const selectors = [
    `button:has-text("${description}")`,
    `a:has-text("${description}")`,
    `button[class*="${description}"]`,
    `button[type="submit"]`,
  ];
  
  const element = await findElement(page, selectors, description);
  
  if (!element) {
    // محاولة استخدام JavaScript مباشرة
    const clicked = await page.evaluate((desc) => {
      const buttons = Array.from(document.querySelectorAll('button, a, [role="button"]'));
      
      for (const btn of buttons) {
        const text = (btn.textContent || btn.innerText || '').toLowerCase();
        const title = (btn.title || '').toLowerCase();
        const className = (btn.className || '').toLowerCase();
        
        if (
          (desc.includes('حفظ') && (text.includes('حفظ') || text.includes('إنشاء') || text.includes('save'))) ||
          (desc.includes('تسجيل') && (text.includes('تسجيل') || text.includes('دخول') || text.includes('login'))) ||
          (desc.includes('إضافة') && (text.includes('إضافة') || text.includes('جديد') || text.includes('add'))) ||
          (desc.includes('حجز') && (text.includes('حجز') || text.includes('booking'))) ||
          (desc.includes('تحويل') && (text.includes('تحويل') || text.includes('transfer'))) ||
          (desc.includes('قبول') && (text.includes('قبول') || text.includes('accept'))) ||
          (desc.includes('رفض') && (text.includes('رفض') || text.includes('reject')))
        ) {
          if (btn.offsetParent !== null && !btn.disabled) {
            btn.scrollIntoView({ behavior: 'smooth', block: 'center' });
            btn.click();
            return true;
          }
        }
      }
      return false;
    }, description);
    
    if (clicked) {
      log.success(`تم الضغط على ${description} باستخدام JavaScript`);
      await page.waitForTimeout(1000);
      return true;
    } else {
      log.error(`فشل العثور على: ${description}`);
      return false;
    }
  }
  
  try {
    await element.scrollIntoView();
    await page.waitForTimeout(300);
    await element.click();
    await page.waitForTimeout(1000);
    log.success(`تم الضغط على ${description}`);
    return true;
  } catch (error) {
    log.error(`خطأ في الضغط: ${error.message}`);
    return false;
  }
}

// تسجيل الدخول الذكي
async function smartLogin(page) {
  log.action('تسجيل الدخول...');
  
  await page.goto(`${FRONTEND_URL}/login`, { waitUntil: 'networkidle2', timeout: 30000 });
  await page.waitForTimeout(2000);
  
  // البحث عن حقول تسجيل الدخول
  const loginFields = await page.evaluate(() => {
    const inputs = Array.from(document.querySelectorAll('input'));
    const result = { username: null, password: null };
    
    for (const input of inputs) {
      const type = input.type.toLowerCase();
      const placeholder = (input.placeholder || '').toLowerCase();
      const name = (input.name || '').toLowerCase();
      
      if (type === 'text' || type === 'email' || placeholder.includes('اسم') || name.includes('user') || name.includes('name')) {
        result.username = input;
      } else if (type === 'password') {
        result.password = input;
      }
    }
    
    return {
      usernameFound: result.username !== null,
      passwordFound: result.password !== null,
    };
  });
  
  log.info(`حقول تسجيل الدخول: ${JSON.stringify(loginFields)}`);
  
  // ملء اسم المستخدم
  await smartFill(page, 'اسم المستخدم', 'admin');
  await page.waitForTimeout(500);
  
  // ملء كلمة المرور
  await smartFill(page, 'كلمة المرور', 'admin123');
  await page.waitForTimeout(500);
  
  // الضغط على زر تسجيل الدخول
  await smartClick(page, 'تسجيل الدخول');
  await page.waitForTimeout(5000);
  
  // التحقق من النجاح
  const currentUrl = page.url();
  if (!currentUrl.includes('/login') && !currentUrl.includes('/activation')) {
    log.success('تم تسجيل الدخول بنجاح!');
    return true;
  } else {
    log.error('فشل تسجيل الدخول');
    return false;
  }
}

// اختبار الحجز
async function testBooking(page) {
  log.action('اختبار الحجز...');
  
  await page.goto(`${FRONTEND_URL}/bookings`, { waitUntil: 'networkidle2' });
  await page.waitForTimeout(3000);
  
  // فتح فورم الحجز
  await smartClick(page, 'حجز جديد');
  await page.waitForTimeout(2000);
  
  // ملء البيانات
  await smartFill(page, 'اسم العميل', 'عميل اختبار DOM');
  await smartFill(page, 'رقم الهاتف', '01012345678');
  await smartFill(page, 'الوجهة', 'شرم الشيخ');
  await smartFill(page, 'تاريخ الرحلة', '2025-06-15');
  await smartFill(page, 'عدد الليالي', '3');
  await smartFill(page, 'عدد البالغين', '2');
  await smartFill(page, 'سعر الفرد', '5000');
  await smartFill(page, 'المبلغ المدفوع', '3000');
  
  await page.waitForTimeout(1000);
  
  // حفظ
  await smartClick(page, 'حفظ');
  await page.waitForTimeout(3000);
  
  log.success('تم اختبار الحجز');
}

// الاختبار الرئيسي
async function runLiveTest() {
  console.log('\n\x1b[36m╔══════════════════════════════════════╗\x1b[0m');
  console.log('\x1b[36m║  🚀 اختبار مباشر باستخدام DOM      ║\x1b[0m');
  console.log('\x1b[36m╚══════════════════════════════════════╝\x1b[0m\n');
  
  log.info('🚀 تشغيل المتصفح...');
  const browser = await puppeteer.launch({
    headless: false, // عرض المتصفح على الشاشة
    defaultViewport: null, // استخدام حجم الشاشة الكامل
    args: [
      '--start-maximized',
      '--disable-blink-features=AutomationControlled',
      '--window-size=1920,1080',
    ],
    slowMo: 150, // إبطاء قليلاً لسهولة المراقبة
    devtools: false, // فتح DevTools
  });
  
  log.success('✅ تم فتح المتصفح - يجب أن تراه على شاشتك الآن!');
  
  const page = await browser.newPage();
  
  // مراقبة الأخطاء
  page.on('console', msg => {
    if (msg.type() === 'error') {
      log.error(`[Console] ${msg.text()}`);
    }
  });
  
  page.on('pageerror', error => {
    log.error(`[Page Error] ${error.message}`);
  });
  
  try {
    log.info('\n📋 بدء الاختبارات...\n');
    
    // تسجيل الدخول
    log.action('الخطوة 1: تسجيل الدخول');
    if (await smartLogin(page)) {
      await page.waitForTimeout(2000);
      
      // اختبار الحجز
      log.action('\nالخطوة 2: اختبار الحجز');
      await testBooking(page);
      
      log.success('\n✅ اكتمل الاختبار!');
      log.info('\n📸 يمكنك مراجعة ما حدث في المتصفح المفتوح');
    } else {
      log.error('\n❌ فشل تسجيل الدخول');
    }
  } catch (error) {
    log.error(`\n❌ خطأ: ${error.message}`);
    console.error(error);
    await page.screenshot({ path: 'error-screenshot.png', fullPage: true });
    log.info('📸 تم حفظ لقطة شاشة للخطأ في error-screenshot.png');
  } finally {
    log.info('\n⏳ انتظار 60 ثانية قبل الإغلاق...');
    log.info('💡 يمكنك مراجعة المتصفح المفتوح الآن');
    await page.waitForTimeout(60000);
    log.info('🔒 إغلاق المتصفح...');
    await browser.close();
    log.success('✅ تم إغلاق المتصفح');
  }
}

runLiveTest().catch(console.error);

