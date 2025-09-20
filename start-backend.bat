@echo off
echo Starting Grilli Restaurant Backend API...
echo.

cd backend

echo Installing dependencies...
call npm install

echo.
echo Starting server...
echo API will be available at: http://localhost:3000
echo Health check: http://localhost:3000/health
echo.

call npm start

pause
