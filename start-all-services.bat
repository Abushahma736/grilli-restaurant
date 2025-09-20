@echo off
echo ========================================
echo    Grilli Restaurant - Start All Services
echo ========================================
echo.

echo Starting Backend Server...
start "Backend Server" cmd /k "cd /d %~dp0backend && node server.js"

echo Waiting 5 seconds for backend to start...
timeout /t 5 /nobreak > nul

echo Starting Frontend Server...
start "Frontend Server" cmd /k "cd /d %~dp0frontend && python -m http.server 8000"

echo Waiting 3 seconds for frontend to start...
timeout /t 3 /nobreak > nul

echo.
echo ========================================
echo    Services Started Successfully!
echo ========================================
echo.
echo Backend API: http://localhost:3000
echo Frontend Website: http://localhost:8000
echo Admin Portal: http://localhost:8000/admin.html
echo.
echo Press any key to open the website...
pause > nul

start http://localhost:8000
start http://localhost:8000/admin.html

echo.
echo Both windows will stay open. Close them to stop the services.
echo.
pause
