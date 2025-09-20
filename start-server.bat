@echo off
echo Starting Grilli Restaurant Server...
cd /d "%~dp0backend"
echo Current directory: %CD%
echo Starting Node.js server...
node server.js
pause
