@echo off
echo ========================================
echo    EIRA Dependencies Installation
echo ========================================
echo.

echo Installing Backend Dependencies...
cd Backend
echo Current directory: %cd%
npm install
if %errorlevel% neq 0 (
    echo ERROR: Backend dependencies installation failed!
    pause
    exit /b 1
)
echo Backend dependencies installed successfully!
cd ..

echo.
echo Installing Frontend Dependencies...
cd Frontend
echo Current directory: %cd%
npm install
if %errorlevel% neq 0 (
    echo ERROR: Frontend dependencies installation failed!
    pause
    exit /b 1
)
echo Frontend dependencies installed successfully!
cd ..

echo.
echo ========================================
echo    All Dependencies Installed Successfully!
echo ========================================
echo.
echo Next steps:
echo 1. Configure your .env file in the Backend folder
echo 2. Run start-dev.bat to start both servers
echo.
echo Press any key to continue...
pause > nul
