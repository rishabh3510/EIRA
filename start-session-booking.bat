@echo off
echo ========================================
echo    EIRA Session Booking System
echo ========================================
echo.

echo 🚀 Starting EIRA Backend and Frontend...
echo.

REM Check if we're in the right directory
if not exist "Backend" (
    echo ❌ Error: Backend folder not found!
    echo Please run this script from the EIRA Prototype root directory.
    pause
    exit /b 1
)

if not exist "Frontend" (
    echo ❌ Error: Frontend folder not found!
    echo Please run this script from the EIRA Prototype root directory.
    pause
    exit /b 1
)

echo 📦 Installing Backend Dependencies...
cd Backend
call npm install
if %errorlevel% neq 0 (
    echo ❌ Backend npm install failed!
    pause
    exit /b 1
)

echo.
echo 📦 Installing Frontend Dependencies...
cd ..\Frontend
call npm install
if %errorlevel% neq 0 (
    echo ❌ Frontend npm install failed!
    pause
    exit /b 1
)

echo.
echo 🔧 Starting Backend Server...
cd ..\Backend
start "EIRA Backend" cmd /k "npm start"

echo.
echo ⏳ Waiting for backend to start...
timeout /t 5 /nobreak > nul

echo.
echo 🎨 Starting Frontend Development Server...
cd ..\Frontend
start "EIRA Frontend" cmd /k "npm run dev"

echo.
echo ✅ Both servers are starting!
echo.
echo 📋 Access Points:
echo    🌐 Frontend: http://localhost:3000
echo    🔌 Backend:  http://localhost:5000
echo    📅 Booking:  http://localhost:3000/components/doctorProfile
echo.
echo 🧪 To test the API:
echo    cd Backend
echo    node test-session-booking.js
echo.
echo Press any key to close this window...
pause > nul
