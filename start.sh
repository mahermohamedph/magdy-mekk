#!/bin/bash

echo "========================================"
echo "  نظام إدارة السياحة المتكامل"
echo "  Tourism Management System"
echo "========================================"
echo ""

# Check if pnpm is installed
if ! command -v pnpm &> /dev/null; then
    echo "❌ خطأ: pnpm غير مثبت"
    echo "يرجى تثبيت pnpm أولاً: npm install -g pnpm"
    exit 1
fi

# Check if node_modules exist
if [ ! -d "node_modules" ]; then
    echo "📦 تثبيت الحزم..."
    pnpm install
    if [ $? -ne 0 ]; then
        echo "❌ فشل تثبيت الحزم"
        exit 1
    fi
fi

# Check if backend node_modules exist
if [ ! -d "backend/node_modules" ]; then
    echo "📦 تثبيت حزم الـ Backend..."
    pnpm --filter backend install
fi

# Check if frontend node_modules exist
if [ ! -d "frontend/node_modules" ]; then
    echo "📦 تثبيت حزم الـ Frontend..."
    pnpm --filter frontend install
fi

echo ""
echo "✅ تم التحقق من الحزم"
echo ""
echo "🚀 بدء تشغيل المشروع..."
echo "   - Backend: http://localhost:3000"
echo "   - Frontend: http://localhost:5173"
echo ""
echo "اضغط Ctrl+C لإيقاف الخوادم"
echo ""

# Start both servers
pnpm dev

