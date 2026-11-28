@echo off
title Push Project to New GitHub Repository
cd /d "%~dp0"
echo ===================================================
echo   PUSH PROJECT TO NEW GITHUB REPOSITORY
echo ===================================================
echo.
set /p REPO_URL="Enter the GitHub URL provided by your Sir: "

if "%REPO_URL%"=="" (
    echo Error: No repository URL provided!
    pause
    exit /b
)

echo.
echo Setting remote origin to: %REPO_URL%
git remote set-url origin %REPO_URL%

echo.
echo Pushing main branch to new repository...
git push -u origin main --force

echo.
echo ===================================================
echo Done! Please check the output above.
echo ===================================================
pause
