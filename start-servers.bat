@echo off
echo =====================================================
echo   Starting Grilli Restaurant - Full Stack Website
echo =====================================================
echo.

REM Add MySQL to PATH for this session
set PATH=%PATH%;C:\Program Files\MySQL\MySQL Server 8.0\bin

echo [1/3] Starting Backend API Server...
start "Grilli Backend API" cmd /k "cd /d "%~dp0backend" && echo Backend Server Starting... && node server.js"

echo.
echo [2/3] Waiting for backend to initialize...
timeout /t 5 /nobreak > nul

echo.
echo [3/3] Starting Frontend Web Server...
start "Grilli Frontend" cmd /k "cd /d "%~dp0frontend" && echo Frontend Server Starting... && python -m http.server 8000"

echo.
echo =====================================================
echo   Grilli Restaurant is now running!
echo =====================================================
echo.
echo 🍽️  Main Website:  http://localhost:8000/index.html
echo 👨‍💼  Admin Panel:   http://localhost:8000/admin.html
echo 🔧  API Health:    http://localhost:3000/health
echo 📊  API Base:      http://localhost:3000/api
echo.
echo 🔑  Admin Login: admin@grilli.com / admin123
echo.
echo ⚠️  Do NOT close the terminal windows that opened!
echo    They are keeping your servers running.
echo.
echo Press any key to open the website in your browser...
pause > nul

REM Open website in default browser with cache busting
start http://localhost:8000/index.html?v=%time:~0,8%
echo.
echo ⚠️  If you see a 404 error, try these solutions:
echo    1. Press Ctrl+F5 to hard refresh (clear cache)
echo    2. Open browser in Incognito/Private mode
echo    3. Try: http://localhost:8000/test.html (debug page)
echo    4. Clear browser cache manually
echo.

echo.
echo Website opened! Keep this window and the server windows open.
echo.
echo Press any key to exit this setup script...
pause > nul
