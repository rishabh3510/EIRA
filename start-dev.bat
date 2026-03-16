@echo off
echo ========================================
echo    EIRA Development Environment Setup
echo ========================================
echo.

echo Starting Backend Server...
cd Backend
start "EIRA Backend" cmd /k "npm run dev"
cd ..

echo.
echo Waiting 5 seconds for backend to initialize...
timeout /t 5 /nobreak > nul

echo Starting Frontend Server...
cd Frontend
start "EIRA Frontend" cmd /k "npm run dev"
cd ..

echo.
echo ========================================
echo    EIRA Development Servers Started!
echo ========================================
echo.
echo Backend: http://localhost:5000
echo Frontend: http://localhost:3000
echo.
echo Press any key to close this window...
pause > nul
