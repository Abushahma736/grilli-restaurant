@echo off
echo ========================================
echo    Grilli Restaurant - Keep Server Running
echo ========================================
echo.

:start_server
echo Starting server at %date% %time%
cd /d "%~dp0backend"
node server.js

echo.
echo Server stopped at %date% %time%
echo Restarting in 5 seconds...
timeout /t 5 /nobreak > nul

goto start_server
