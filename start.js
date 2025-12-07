import { execSync, spawn } from 'child_process';
import { existsSync } from 'fs';

const isProduction = process.env.NODE_ENV === 'production' || process.argv.includes('--prod');

// التحقق من وجود pnpm وتثبيته إذا لم يكن موجوداً
function ensurePnpm() {
  try {
    execSync('pnpm --version', { stdio: 'ignore' });
    console.log('✅ pnpm موجود');
  } catch (error) {
    console.log('📦 تثبيت pnpm...');
    try {
      execSync('npm install -g pnpm', { stdio: 'inherit' });
      console.log('✅ تم تثبيت pnpm بنجاح');
    } catch (installError) {
      console.error('❌ فشل تثبيت pnpm. يرجى تثبيته يدوياً: npm install -g pnpm');
      process.exit(1);
    }
  }
}

// تثبيت dependencies إذا لم تكن موجودة
function ensureDependencies() {
  if (!existsSync('node_modules')) {
    console.log('📦 تثبيت dependencies...');
    execSync('pnpm install', { stdio: 'inherit' });
  }
}

// بناء المشروع في وضع الإنتاج
function buildForProduction() {
  if (isProduction) {
    console.log('🔨 بناء المشروع في وضع الإنتاج...');
    
    // بناء backend
    console.log('📦 بناء Backend...');
    try {
      execSync('pnpm --filter backend build', { stdio: 'inherit' });
      console.log('✅ تم بناء Backend بنجاح');
    } catch (error) {
      console.error('❌ فشل بناء Backend');
      throw error;
    }
    
    // بناء frontend
    console.log('📦 بناء Frontend...');
    try {
      execSync('pnpm --filter frontend build', { stdio: 'inherit' });
      console.log('✅ تم بناء Frontend بنجاح');
    } catch (error) {
      console.error('❌ فشل بناء Frontend');
      throw error;
    }
    
    console.log('✅ تم البناء بنجاح');
  }
}

// تشغيل السيرفر
function startServer() {
  if (isProduction) {
    console.log('🚀 تشغيل السيرفر في وضع الإنتاج...');
    console.log('📡 Backend على http://localhost:7700');
    console.log('🌐 Frontend على http://localhost:7701');
    
    // تشغيل backend في وضع الإنتاج
    const backend = spawn('pnpm', ['--filter', 'backend', 'start:tsx'], {
      stdio: 'inherit',
      shell: true,
      env: { ...process.env, NODE_ENV: 'production' }
    });
    
    // تشغيل frontend في وضع الإنتاج
    const frontend = spawn('pnpm', ['--filter', 'frontend', 'preview'], {
      stdio: 'inherit',
      shell: true,
      env: { ...process.env, NODE_ENV: 'production' }
    });
    
    // إغلاق كل شيء عند إغلاق العملية
    process.on('SIGINT', () => {
      backend.kill();
      frontend.kill();
      process.exit();
    });
    
    process.on('SIGTERM', () => {
      backend.kill();
      frontend.kill();
      process.exit();
    });
  } else {
    console.log('🚀 تشغيل السيرفر في وضع التطوير...');
    console.log('📡 Backend على http://localhost:7700');
    console.log('🌐 Frontend على http://localhost:7701');
    
    // تشغيل backend و frontend معاً
    const backend = spawn('pnpm', ['--filter', 'backend', 'dev'], {
      stdio: 'inherit',
      shell: true
    });
    
    const frontend = spawn('pnpm', ['--filter', 'frontend', 'dev'], {
      stdio: 'inherit',
      shell: true
    });
    
    // إغلاق كل شيء عند إغلاق العملية
    process.on('SIGINT', () => {
      backend.kill();
      frontend.kill();
      process.exit();
    });
    
    process.on('SIGTERM', () => {
      backend.kill();
      frontend.kill();
      process.exit();
    });
  }
}

// التنفيذ
ensurePnpm();
ensureDependencies();
buildForProduction();
startServer();

