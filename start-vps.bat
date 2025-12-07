@echo off
echo ========================================
echo   Starting CRM System on VPS
echo ========================================
echo.

REM Check if node_modules exists
if not exist "node_modules\" (
    echo Installing dependencies...
    call pnpm install
    echo.
)

echo Starting CRM System...
echo.
echo Backend will be available at:
echo   - Local:   http://localhost:7700
echo   - Network: http://93.127.142.203:7700
echo.
echo Frontend will be available at:
echo   - Local:   http://localhost:7701
echo   - Network: http://93.127.142.203:7701
echo.
echo Press Ctrl+C to stop the server
echo ========================================
echo.

REM Start both backend and frontend
call pnpm run dev

pause



