@echo off
chcp 65001 >nul
echo ========================================
echo   نظام إدارة السياحة المتكامل
echo   Tourism Management System
echo ========================================
echo.

REM Check if pnpm is installed
where pnpm >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo ❌ خطأ: pnpm غير مثبت
    echo يرجى تثبيت pnpm أولاً: npm install -g pnpm
    pause
    exit /b 1
)

REM Check if node_modules exist
if not exist "node_modules\" (
    echo 📦 تثبيت الحزم...
    call pnpm install
    if %ERRORLEVEL% NEQ 0 (
        echo ❌ فشل تثبيت الحزم
        pause
        exit /b 1
    )
)

REM Check if backend node_modules exist
if not exist "backend\node_modules\" (
    echo 📦 تثبيت حزم الـ Backend...
    call pnpm --filter backend install
)

REM Check if frontend node_modules exist
if not exist "frontend\node_modules\" (
    echo 📦 تثبيت حزم الـ Frontend...
    call pnpm --filter frontend install
)

echo.
echo ✅ تم التحقق من الحزم
echo.
echo 🚀 بدء تشغيل المشروع...
echo    - Backend: http://localhost:3000
echo    - Frontend: http://localhost:5173
echo.
echo اضغط Ctrl+C لإيقاف الخوادم
echo.

REM Start both servers
call pnpm dev

pause

