# Production Build Script
# بناء المشروع بالكامل للإنتاج

$ErrorActionPreference = "Stop"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Building Production Environment" -ForegroundColor Cyan
Write-Host "   بناء بيئة الإنتاج" -ForegroundColor Cyan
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

# Function to check if command exists
function Test-Command {
    param([string]$Command)
    $null = Get-Command $Command -ErrorAction SilentlyContinue
    return $?
}

# Check prerequisites
Write-Host "[0/5] Checking prerequisites..." -ForegroundColor Yellow
if (-not (Test-Command "node")) {
    Write-Host "   ❌ Node.js is not installed!" -ForegroundColor Red
    exit 1
}
if (-not (Test-Command "npm")) {
    Write-Host "   ❌ npm is not installed!" -ForegroundColor Red
    exit 1
}
Write-Host "   ✅ Prerequisites OK" -ForegroundColor Green
Write-Host ""

# Clean previous builds
Write-Host "[1/5] Cleaning previous builds..." -ForegroundColor Yellow
if (Test-Path (Join-Path $backendDir "dist")) {
    Remove-Item -Path (Join-Path $backendDir "dist") -Recurse -Force -ErrorAction SilentlyContinue
    Write-Host "   ✅ Backend dist cleaned" -ForegroundColor Green
}
if (Test-Path (Join-Path $frontendDir "dist")) {
    Remove-Item -Path (Join-Path $frontendDir "dist") -Recurse -Force -ErrorAction SilentlyContinue
    Write-Host "   ✅ Frontend dist cleaned" -ForegroundColor Green
}
Write-Host ""

# Install dependencies (if needed)
Write-Host "[2/5] Installing dependencies..." -ForegroundColor Yellow
Push-Location $projectRoot
try {
    if (Test-Path "node_modules") {
        Write-Host "   Skipping root dependencies" -ForegroundColor Gray
    } else {
        npm install
        if ($LASTEXITCODE -ne 0) {
            throw "Root dependencies installation failed"
        }
    }
} catch {
    Write-Host "   ❌ Dependencies installation failed: $_" -ForegroundColor Red
    Pop-Location
    exit 1
}
Pop-Location

Push-Location $backendDir
try {
    if (Test-Path "node_modules") {
        Write-Host "   Skipping backend dependencies" -ForegroundColor Gray
    } else {
        npm install
        if ($LASTEXITCODE -ne 0) {
            throw "Backend dependencies installation failed"
        }
    }
} catch {
    Write-Host "   ❌ Backend dependencies installation failed: $_" -ForegroundColor Red
    Pop-Location
    exit 1
}
Pop-Location

Push-Location $frontendDir
try {
    if (Test-Path "node_modules") {
        Write-Host "   Skipping frontend dependencies" -ForegroundColor Gray
    } else {
        npm install
        if ($LASTEXITCODE -ne 0) {
            throw "Frontend dependencies installation failed"
        }
    }
} catch {
    Write-Host "   ❌ Frontend dependencies installation failed: $_" -ForegroundColor Red
    Pop-Location
    exit 1
}
Pop-Location
Write-Host "   ✅ Dependencies installed" -ForegroundColor Green
Write-Host ""

# Build Backend
Write-Host "[3/5] Building Backend..." -ForegroundColor Yellow
Push-Location $backendDir
try {
    $env:NODE_ENV = "production"
    npm run build
    if ($LASTEXITCODE -ne 0) {
        throw "Backend build failed"
    }
    if (-not (Test-Path "dist/index.js")) {
        throw "Backend build output not found"
    }
    Write-Host "   ✅ Backend built successfully" -ForegroundColor Green
} catch {
    Write-Host "   ❌ Backend build failed: $_" -ForegroundColor Red
    Pop-Location
    exit 1
}
Pop-Location
Write-Host ""

# Build Frontend
Write-Host "[4/5] Building Frontend..." -ForegroundColor Yellow
Push-Location $frontendDir
try {
    $env:NODE_ENV = "production"
    $env.VITE_API_URL = "http://localhost:7700"
    npm run build
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend build failed"
    }
    if (-not (Test-Path "dist/index.html")) {
        throw "Frontend build output not found"
    }
    Write-Host "   ✅ Frontend built successfully" -ForegroundColor Green
} catch {
    Write-Host "   ❌ Frontend build failed: $_" -ForegroundColor Red
    Pop-Location
    exit 1
}
Pop-Location
Write-Host ""

# Verify builds
Write-Host "[5/5] Verifying builds..." -ForegroundColor Yellow
$backendDist = Join-Path $backendDir "dist"
$frontendDist = Join-Path $frontendDir "dist"

if (-not (Test-Path (Join-Path $backendDist "index.js"))) {
    Write-Host "   ❌ Backend build verification failed" -ForegroundColor Red
    exit 1
}
if (-not (Test-Path (Join-Path $frontendDist "index.html"))) {
    Write-Host "   ❌ Frontend build verification failed" -ForegroundColor Red
    exit 1
}
Write-Host "   ✅ Builds verified" -ForegroundColor Green
Write-Host ""

# Return to project root
Set-Location $projectRoot

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   ✅ Production Build Completed!" -ForegroundColor Green
Write-Host "   ✅ تم بناء بيئة الإنتاج بنجاح!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Build outputs:" -ForegroundColor Yellow
Write-Host "  Backend:  $backendDist" -ForegroundColor Cyan
Write-Host "  Frontend: $frontendDist" -ForegroundColor Cyan
Write-Host ""
Write-Host "To start production servers, run:" -ForegroundColor Yellow
Write-Host "  .\start-production.ps1" -ForegroundColor Green
Write-Host ""

