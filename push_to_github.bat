@echo off
title Push Changes to GitHub
cd /d "%~dp0"
echo ===================================================
echo Pushing changes to https://github.com/jothi-911/TFG.git
echo ===================================================
echo.
git push -u origin main --force
echo.
echo ===================================================
echo Done! Please verify the output above.
echo ===================================================
pause
