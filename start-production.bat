@echo off
echo Starting Production Server...
echo.

cd backend
if not exist dist (
    echo Building backend...
    call pnpm build
)

echo Starting backend on port 7700...
start "Backend Server" cmd /k "pnpm start"

timeout /t 3 /nobreak >nul

cd ..\frontend
if not exist dist (
    echo Building frontend...
    call pnpm build
)

echo Starting frontend preview on port 7701...
start "Frontend Server" cmd /k "pnpm preview"

echo.
echo Production servers started!
echo Backend: http://localhost:7700
echo Frontend: http://localhost:7701
pause

