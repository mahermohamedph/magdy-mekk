# ===========================================
# فتح البورتات 7700 و 7701 في Windows Firewall
# ===========================================
# يجب تشغيل هذا السكريبت كـ Administrator على الـ VPS
# ===========================================

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   فتح البورتات الجديدة للمشروع" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# فتح بورت Backend (7700)
Write-Host "🔓 فتح بورت Backend (7700)..." -ForegroundColor Yellow
try {
    New-NetFirewallRule -DisplayName "Tourism CRM Backend - Port 7700" `
                        -Direction Inbound `
                        -LocalPort 7700 `
                        -Protocol TCP `
                        -Action Allow `
                        -Enabled True `
                        -Profile Any `
                        -ErrorAction Stop
    Write-Host "✅ تم فتح بورت 7700 بنجاح" -ForegroundColor Green
} catch {
    if ($_.Exception.Message -like "*already exists*") {
        Write-Host "⚠️  بورت 7700 مفتوح بالفعل" -ForegroundColor Yellow
    } else {
        Write-Host "❌ خطأ في فتح بورت 7700: $($_.Exception.Message)" -ForegroundColor Red
    }
}

Write-Host ""

# فتح بورت Frontend (7701)
Write-Host "🔓 فتح بورت Frontend (7701)..." -ForegroundColor Yellow
try {
    New-NetFirewallRule -DisplayName "Tourism CRM Frontend - Port 7701" `
                        -Direction Inbound `
                        -LocalPort 7701 `
                        -Protocol TCP `
                        -Action Allow `
                        -Enabled True `
                        -Profile Any `
                        -ErrorAction Stop
    Write-Host "✅ تم فتح بورت 7701 بنجاح" -ForegroundColor Green
} catch {
    if ($_.Exception.Message -like "*already exists*") {
        Write-Host "⚠️  بورت 7701 مفتوح بالفعل" -ForegroundColor Yellow
    } else {
        Write-Host "❌ خطأ في فتح بورت 7701: $($_.Exception.Message)" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "✅ تم الانتهاء من فتح البورتات" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "البورتات المفتوحة:" -ForegroundColor White
Write-Host "  ✓ Backend:  7700" -ForegroundColor Green
Write-Host "  ✓ Frontend: 7701" -ForegroundColor Green
Write-Host ""
Write-Host "يمكنك الآن الوصول للمشروع عبر:" -ForegroundColor White
Write-Host "  🌐 http://93.127.142.203:7701" -ForegroundColor Cyan
Write-Host ""

# التحقق من البورتات
Write-Host "🔍 التحقق من البورتات المفتوحة..." -ForegroundColor Yellow
Write-Host ""
Get-NetFirewallRule | Where-Object { $_.DisplayName -like "*Tourism*7700*" -or $_.DisplayName -like "*Tourism*7701*" } | Select-Object DisplayName, Enabled, Direction | Format-Table -AutoSize

Write-Host ""
Write-Host "اضغط أي زر للخروج..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
