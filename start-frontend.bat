@echo off
echo Starting Grilli Restaurant Frontend...
cd /d "%~dp0frontend"
echo Current directory: %CD%
echo Starting Python HTTP server on port 8000...
python -m http.server 8000
pause