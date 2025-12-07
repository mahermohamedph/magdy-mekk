# ========================================
# Windows Firewall Setup for CRM System
# ========================================

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Windows Firewall Configuration" -ForegroundColor Yellow
Write-Host "========================================`n" -ForegroundColor Cyan

# Check if running as Administrator
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

if (-not $isAdmin) {
    Write-Host "ERROR: This script must be run as Administrator!" -ForegroundColor Red
    Write-Host "`nPlease:" -ForegroundColor Yellow
    Write-Host "1. Right-click PowerShell" -ForegroundColor White
    Write-Host "2. Select 'Run as Administrator'" -ForegroundColor White
    Write-Host "3. Run this script again`n" -ForegroundColor White
    pause
    exit
}

Write-Host "Checking existing firewall rules..." -ForegroundColor Cyan

# Remove existing rules if any
$existingRules = Get-NetFirewallRule -DisplayName "CRM*" -ErrorAction SilentlyContinue
if ($existingRules) {
    Write-Host "Removing old firewall rules..." -ForegroundColor Yellow
    Remove-NetFirewallRule -DisplayName "CRM*" -ErrorAction SilentlyContinue
}

Write-Host "`nAdding new firewall rules..." -ForegroundColor Cyan

# Add Backend Port (4000)
try {
    New-NetFirewallRule `
        -DisplayName "CRM Backend (Port 4000)" `
        -Description "Allows inbound connections to CRM Backend API" `
        -Direction Inbound `
        -LocalPort 4000 `
        -Protocol TCP `
        -Action Allow `
        -Enabled True `
        -Profile Any | Out-Null
    
    Write-Host "✅ Backend Port 4000: Opened" -ForegroundColor Green
} catch {
    Write-Host "❌ Failed to open Backend Port 4000" -ForegroundColor Red
    Write-Host "   Error: $_" -ForegroundColor Red
}

# Add Frontend Port (4001)
try {
    New-NetFirewallRule `
        -DisplayName "CRM Frontend (Port 4001)" `
        -Description "Allows inbound connections to CRM Frontend" `
        -Direction Inbound `
        -LocalPort 4001 `
        -Protocol TCP `
        -Action Allow `
        -Enabled True `
        -Profile Any | Out-Null
    
    Write-Host "✅ Frontend Port 4001: Opened" -ForegroundColor Green
} catch {
    Write-Host "❌ Failed to open Frontend Port 4001" -ForegroundColor Red
    Write-Host "   Error: $_" -ForegroundColor Red
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Firewall Configuration Complete!" -ForegroundColor Green
Write-Host "========================================`n" -ForegroundColor Cyan

Write-Host "Verifying firewall rules..." -ForegroundColor Cyan
Get-NetFirewallRule -DisplayName "CRM*" | Format-Table -Property DisplayName, Enabled, Direction, Action

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Testing Ports" -ForegroundColor Yellow
Write-Host "========================================`n" -ForegroundColor Cyan

# Test if ports are in use
$port4000 = Get-NetTCPConnection -LocalPort 4000 -ErrorAction SilentlyContinue
$port4001 = Get-NetTCPConnection -LocalPort 4001 -ErrorAction SilentlyContinue

if ($port4000) {
    Write-Host "✅ Port 4000 is active" -ForegroundColor Green
} else {
    Write-Host "ℹ️  Port 4000 is not in use (start the server to use it)" -ForegroundColor Yellow
}

if ($port4001) {
    Write-Host "✅ Port 4001 is active" -ForegroundColor Green
} else {
    Write-Host "ℹ️  Port 4001 is not in use (start the server to use it)" -ForegroundColor Yellow
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Access URLs" -ForegroundColor Green
Write-Host "========================================`n" -ForegroundColor Cyan

Write-Host "Local Access:" -ForegroundColor Yellow
Write-Host "  Backend:  http://localhost:4000" -ForegroundColor White
Write-Host "  Frontend: http://localhost:4001" -ForegroundColor White

Write-Host "`nNetwork Access (VPS):" -ForegroundColor Yellow
Write-Host "  Backend:  http://93.127.142.203:4000" -ForegroundColor Cyan
Write-Host "  Frontend: http://93.127.142.203:4001" -ForegroundColor Cyan

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Setup Complete! ✅" -ForegroundColor Green
Write-Host "========================================`n" -ForegroundColor Cyan

Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host "1. Start the CRM system: .\start-vps.bat" -ForegroundColor White
Write-Host "2. Access from any device: http://93.127.142.203:4001`n" -ForegroundColor White

pause



