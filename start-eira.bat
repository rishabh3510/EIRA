@echo off
echo ========================================
echo    EIRA - Peer Groups System Startup
echo ========================================
echo.

echo [1/3] Starting Backend Server...
cd /d "c:\Users\risha\OneDrive\Desktop\Documents\EIRA Prototype\Backend"
start "EIRA Backend" cmd /k "npm start"

echo [2/3] Waiting for backend to initialize...
timeout /t 5 /nobreak > nul

echo [3/3] Starting Frontend Server...
cd /d "c:\Users\risha\OneDrive\Desktop\Documents\EIRA Prototype\Frontend"
start "EIRA Frontend" cmd /k "npm run dev"

echo.
echo ========================================
echo    EIRA System Started Successfully!
echo ========================================
echo.
echo Frontend: http://localhost:3000
echo Backend:  http://localhost:5000
echo Health:   http://localhost:5000/health
echo.
echo Press any key to open the application...
pause > nul

start http://localhost:3000

echo.
echo System is running! Close this window when done.
pause
