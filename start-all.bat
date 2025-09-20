@echo off
echo Starting Grilli Restaurant - Full Stack Application
echo.

echo Starting Backend API...
start "Backend API" cmd /k "cd backend && npm install && npm start"

echo.
echo Waiting for backend to start...
timeout /t 5 /nobreak > nul

echo Starting Frontend...
start "Frontend" cmd /k "cd frontend && python -m http.server 8000"

echo.
echo ========================================
echo Grilli Restaurant is now running!
echo ========================================
echo.
echo Frontend: http://localhost:8000/index.html
echo Admin:    http://localhost:8000/admin.html
echo API:      http://localhost:3000/health
echo.
echo Press any key to exit...
pause > nul
