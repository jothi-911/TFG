@echo off
title Metaverse & V-Guard Launcher
echo ====================================================
echo Starting Metaverse Backend (Port 5001)...
echo ====================================================
start "Metaverse Backend" cmd /k "cd /d %~dp0backend && node server.js"

echo ====================================================
echo Starting Metaverse Frontend (Port 5173)...
echo ====================================================
start "Metaverse Frontend" cmd /k "cd /d %~dp0 && npm run dev"

echo.
echo ====================================================
echo Both servers are launching!
echo Once loaded:
echo - Main App:    http://localhost:5173
echo - V-Guard UI:  http://localhost:5001/vguard/
echo ====================================================
echo.
pause
