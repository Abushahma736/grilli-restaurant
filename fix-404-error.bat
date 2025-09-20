@echo off
echo ========================================
echo   🔧 Fixing 404 Error - Grilli Restaurant
echo ========================================
echo.

REM Kill any existing Python servers
echo [1/5] Stopping existing frontend servers...
taskkill /F /IM python.exe /T 2>nul
timeout /t 2 /nobreak > nul

REM Kill any existing Node servers
echo [2/5] Stopping existing backend servers...
for /f "tokens=5" %%i in ('netstat -aon ^| findstr ":3000"') do (
    taskkill /F /PID %%i 2>nul
)
timeout /t 2 /nobreak > nul

REM Navigate to project directory
echo [3/5] Navigating to project directory...
cd /d "%~dp0"

REM Start backend server
echo [4/5] Starting backend server...
start "Grilli Backend" cmd /k "cd backend && echo Backend starting on port 3000... && node server.js"
timeout /t 3 /nobreak > nul

REM Start frontend server
echo [5/5] Starting frontend server...
cd frontend
start "Grilli Frontend" cmd /k "echo Frontend starting on port 8000... && python -m http.server 8000 --bind localhost"

echo.
echo ✅ Servers restarted successfully!
echo.
echo 📋 Testing URLs:
echo    • Main Site: http://localhost:8000/index.html
echo    • Debug Page: http://localhost:8000/test.html  
echo    • Admin Panel: http://localhost:8000/admin.html
echo    • API Health: http://localhost:3000/health
echo.
echo 🔧 If 404 error persists:
echo    1. Press Ctrl+Shift+Delete to clear browser cache
echo    2. Open browser in Private/Incognito mode
echo    3. Try different URLs above
echo    4. Check if antivirus/firewall is blocking
echo.

timeout /t 3 /nobreak > nul
echo Opening test page to verify...
start http://localhost:8000/test.html

echo.
echo Press any key to exit...
pause > nul
