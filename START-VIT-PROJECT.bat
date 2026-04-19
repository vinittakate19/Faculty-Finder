@echo off
echo ======================================================================
echo    VIT Faculty Finder - Quick Start
echo ======================================================================
echo.
echo Starting Backend Server...
start "VIT Backend" cmd /k "cd faculty-finder\backend && python start-backend.py"
timeout /t 3 /nobreak >nul

echo Starting Frontend Server...
start "VIT Frontend" cmd /k "cd faculty-finder && python start-frontend.py"

echo.
echo ======================================================================
echo    Both servers are starting in separate windows!
echo ======================================================================
echo.
echo Backend:  http://localhost:8000
echo Frontend: http://localhost:8080
echo.
echo Press any key to exit this window...
pause >nul
