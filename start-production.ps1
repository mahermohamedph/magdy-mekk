# Production Startup Script
# تشغيل المشروع بالكامل في وضع الإنتاج

$ErrorActionPreference = "Stop"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Starting Production Environment" -ForegroundColor Cyan
Write-Host "   تشغيل بيئة الإنتاج" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Get the project root directory
$projectRoot = $PSScriptRoot
if (-not $projectRoot) {
    $projectRoot = Get-Location
}

$backendDir = Join-Path $projectRoot "backend"
$frontendDir = Join-Path $projectRoot "frontend"

# Set environment to production
$env:NODE_ENV = "production"

# Function to kill process on port
function Stop-ProcessOnPort {
    param([int]$Port)
    $connections = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue
    foreach ($conn in $connections) {
        if ($conn.OwningProcess) {
            Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue
        }
    }
}

# Stop any existing processes
Write-Host "[1/6] Cleaning up existing processes..." -ForegroundColor Yellow
Stop-ProcessOnPort -Port 7700
Stop-ProcessOnPort -Port 7701
Start-Sleep -Seconds 2
Write-Host "   ✅ Cleanup done" -ForegroundColor Green
Write-Host ""

# Verify builds exist
Write-Host "[2/6] Verifying builds..." -ForegroundColor Yellow
$backendDist = Join-Path $backendDir "dist\index.js"
$frontendDist = Join-Path $frontendDir "dist\index.html"

if (-not (Test-Path $backendDist)) {
    Write-Host "   ❌ Backend build not found! Run .\build-production.ps1 first" -ForegroundColor Red
    exit 1
}
if (-not (Test-Path $frontendDist)) {
    Write-Host "   ❌ Frontend build not found! Run .\build-production.ps1 first" -ForegroundColor Red
    exit 1
}
Write-Host "   ✅ Builds verified" -ForegroundColor Green
Write-Host ""

# Check database exists
Write-Host "[3/6] Checking database..." -ForegroundColor Yellow
$dbPath = Join-Path $backendDir "data\app.db"
if (-not (Test-Path $dbPath)) {
    Write-Host "   ⚠️  Database not found at $dbPath" -ForegroundColor Yellow
    Write-Host "   Creating database directory..." -ForegroundColor Gray
    $dbDir = Split-Path $dbPath
    if (-not (Test-Path $dbDir)) {
        New-Item -ItemType Directory -Path $dbDir -Force | Out-Null
    }
}
Write-Host "   ✅ Database ready" -ForegroundColor Green
Write-Host ""

# Start Backend Server
Write-Host "[4/6] Starting Backend Server..." -ForegroundColor Yellow
Push-Location $backendDir
try {
    $env:NODE_ENV = "production"
    
    # Start backend process
    $backendProcess = Start-Process -FilePath "node" -ArgumentList "dist\index.js" -PassThru -WindowStyle Hidden -RedirectStandardOutput "backend.log" -RedirectStandardError "backend-error.log"
    
    # Wait for server to start
    $maxAttempts = 20
    $attempt = 0
    $backendStarted = $false
    
    while ($attempt -lt $maxAttempts) {
        Start-Sleep -Seconds 1
        $backendRunning = Get-NetTCPConnection -LocalPort 7700 -ErrorAction SilentlyContinue
        if ($backendRunning) {
            $backendStarted = $true
            break
        }
        $attempt++
        if ($attempt % 3 -eq 0) {
            Write-Host "   ⏳ Waiting for backend... ($attempt/$maxAttempts)" -ForegroundColor Gray
        }
    }
    
    if ($backendStarted) {
        Write-Host "   ✅ Backend Server running on http://localhost:7700 (PID: $($backendProcess.Id))" -ForegroundColor Green
        
        # Check for errors in log
        Start-Sleep -Seconds 2
        if (Test-Path "backend-error.log") {
            $errors = Get-Content "backend-error.log" -ErrorAction SilentlyContinue
            if ($errors -and $errors.Length -gt 0) {
                $errorCount = ($errors | Where-Object { $_ -match "error|Error|ERROR" }).Count
                if ($errorCount -gt 0) {
                    Write-Host "   ⚠️  Found $errorCount potential errors in backend log" -ForegroundColor Yellow
                }
            }
        }
    } else {
        Write-Host "   ❌ Backend Server failed to start!" -ForegroundColor Red
        if (Test-Path "backend-error.log") {
            Write-Host "   Backend errors:" -ForegroundColor Red
            Get-Content "backend-error.log" -Tail 10 | ForEach-Object { Write-Host "     $_" -ForegroundColor Red }
        }
        if (-not $backendProcess.HasExited) {
            Stop-Process -Id $backendProcess.Id -Force -ErrorAction SilentlyContinue
        }
        Pop-Location
        exit 1
    }
} catch {
    Write-Host "   ❌ Backend Server error: $_" -ForegroundColor Red
    Pop-Location
    exit 1
}
Pop-Location
Write-Host ""

# Start Frontend Server
Write-Host "[5/6] Starting Frontend Server..." -ForegroundColor Yellow
Push-Location $frontendDir
try {
    $env:NODE_ENV = "production"
    
    # Start frontend process
    $frontendProcess = Start-Process -FilePath "npm" -ArgumentList "run", "preview", "--", "--port", "7701", "--host" -PassThru -WindowStyle Hidden -RedirectStandardOutput "frontend.log" -RedirectStandardError "frontend-error.log"
    
    # Wait for server to start
    $maxAttempts = 20
    $attempt = 0
    $frontendStarted = $false
    
    while ($attempt -lt $maxAttempts) {
        Start-Sleep -Seconds 1
        $frontendRunning = Get-NetTCPConnection -LocalPort 7701 -ErrorAction SilentlyContinue
        if ($frontendRunning) {
            $frontendStarted = $true
            break
        }
        $attempt++
        if ($attempt % 3 -eq 0) {
            Write-Host "   ⏳ Waiting for frontend... ($attempt/$maxAttempts)" -ForegroundColor Gray
        }
    }
    
    if ($frontendStarted) {
        Write-Host "   ✅ Frontend Server running on http://localhost:7701 (PID: $($frontendProcess.Id))" -ForegroundColor Green
        
        # Check for errors in log
        Start-Sleep -Seconds 2
        if (Test-Path "frontend-error.log") {
            $errors = Get-Content "frontend-error.log" -ErrorAction SilentlyContinue
            if ($errors -and $errors.Length -gt 0) {
                $errorCount = ($errors | Where-Object { $_ -match "error|Error|ERROR" }).Count
                if ($errorCount -gt 0) {
                    Write-Host "   ⚠️  Found $errorCount potential errors in frontend log" -ForegroundColor Yellow
                }
            }
        }
    } else {
        Write-Host "   ⚠️  Frontend Server may still be starting..." -ForegroundColor Yellow
        if (Test-Path "frontend-error.log") {
            Write-Host "   Frontend errors:" -ForegroundColor Yellow
            Get-Content "frontend-error.log" -Tail 5 | ForEach-Object { Write-Host "     $_" -ForegroundColor Yellow }
        }
    }
} catch {
    Write-Host "   ⚠️  Frontend Server error: $_" -ForegroundColor Yellow
    $frontendProcess = $null
}
Pop-Location
Write-Host ""

# Final status
Write-Host "[6/6] Final status check..." -ForegroundColor Yellow
$backendRunning = Get-NetTCPConnection -LocalPort 7700 -ErrorAction SilentlyContinue
$frontendRunning = Get-NetTCPConnection -LocalPort 4173 -ErrorAction SilentlyContinue

if ($backendRunning) {
    Write-Host "   ✅ Backend: Running" -ForegroundColor Green
} else {
    Write-Host "   ❌ Backend: Not running" -ForegroundColor Red
}

$frontendRunning = Get-NetTCPConnection -LocalPort 7701 -ErrorAction SilentlyContinue
if ($frontendRunning) {
    Write-Host "   ✅ Frontend: Running" -ForegroundColor Green
} else {
    Write-Host "   ⚠️  Frontend: Not running yet" -ForegroundColor Yellow
}
Write-Host ""

# Return to project root
Set-Location $projectRoot

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   ✅ Production Environment Started!" -ForegroundColor Green
Write-Host "   ✅ تم تشغيل بيئة الإنتاج بنجاح!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Servers:" -ForegroundColor Yellow
Write-Host "  Backend:  http://localhost:7700" -ForegroundColor Cyan
Write-Host "  Frontend: http://localhost:7701" -ForegroundColor Cyan
Write-Host ""
if ($backendProcess) {
    Write-Host "Process IDs:" -ForegroundColor Yellow
    Write-Host "  Backend:  $($backendProcess.Id)" -ForegroundColor Yellow
    if ($frontendProcess) {
        Write-Host "  Frontend: $($frontendProcess.Id)" -ForegroundColor Yellow
    }
    Write-Host ""
}
Write-Host "Logs:" -ForegroundColor Yellow
Write-Host "  Backend:  $backendDir\backend.log" -ForegroundColor Gray
Write-Host "  Frontend: $frontendDir\frontend.log" -ForegroundColor Gray
Write-Host ""
Write-Host "To stop servers:" -ForegroundColor Yellow
Write-Host "  Press Ctrl+C or run: Get-Process -Id $($backendProcess.Id) | Stop-Process -Force" -ForegroundColor Gray
Write-Host ""

# Monitor and keep running
try {
    Write-Host "Monitoring servers (Press Ctrl+C to stop)..." -ForegroundColor Cyan
    Write-Host ""
    
    while ($true) {
        Start-Sleep -Seconds 5
        
        # Check backend
        if ($backendProcess -and $backendProcess.HasExited) {
            Write-Host "❌ Backend server stopped unexpectedly!" -ForegroundColor Red
            if (Test-Path "$backendDir\backend-error.log") {
                Write-Host "Last errors:" -ForegroundColor Red
                Get-Content "$backendDir\backend-error.log" -Tail 5 | ForEach-Object { Write-Host "  $_" -ForegroundColor Red }
            }
            break
        }
        
        # Check frontend
        if ($frontendProcess -and $frontendProcess.HasExited) {
            Write-Host "❌ Frontend server stopped unexpectedly!" -ForegroundColor Red
            if (Test-Path "$frontendDir\frontend-error.log") {
                Write-Host "Last errors:" -ForegroundColor Red
                Get-Content "$frontendDir\frontend-error.log" -Tail 5 | ForEach-Object { Write-Host "  $_" -ForegroundColor Red }
            }
            break
        }
        
        # Check ports
        $backendRunning = Get-NetTCPConnection -LocalPort 7700 -ErrorAction SilentlyContinue
        $frontendRunning = Get-NetTCPConnection -LocalPort 4173 -ErrorAction SilentlyContinue
        
        if (-not $backendRunning -and $backendProcess) {
            Write-Host "⚠️  Backend port 7700 is not listening!" -ForegroundColor Yellow
        }
        $frontendRunning = Get-NetTCPConnection -LocalPort 7701 -ErrorAction SilentlyContinue
        if (-not $frontendRunning -and $frontendProcess) {
            Write-Host "⚠️  Frontend port 7701 is not listening!" -ForegroundColor Yellow
        }
    }
} catch {
    Write-Host ""
    Write-Host "Error monitoring: $_" -ForegroundColor Red
} finally {
    Write-Host ""
    Write-Host "Stopping servers..." -ForegroundColor Yellow
    
    if ($backendProcess -and -not $backendProcess.HasExited) {
        Stop-Process -Id $backendProcess.Id -Force -ErrorAction SilentlyContinue
        Write-Host "   ✅ Backend stopped" -ForegroundColor Green
    }
    
    if ($frontendProcess -and -not $frontendProcess.HasExited) {
        Stop-Process -Id $frontendProcess.Id -Force -ErrorAction SilentlyContinue
        Write-Host "   ✅ Frontend stopped" -ForegroundColor Green
    }
    
    # Clean up ports
    Stop-ProcessOnPort -Port 7700
    Stop-ProcessOnPort -Port 7701
    
    Write-Host "✅ Cleanup done" -ForegroundColor Green
}
