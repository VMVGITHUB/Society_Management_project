@echo off
title SocietyPro Server
color 0A

echo.
echo  ╔══════════════════════════════════════╗
echo  ║       SocietyPro — Starting...       ║
echo  ╚══════════════════════════════════════╝
echo.

:: Check Python
python --version >nul 2>&1 || (
  echo ERROR: Python not found. Install from https://python.org
  pause & exit /b 1
)
echo [OK] Python found

:: Install dependencies
echo [..] Installing packages...
python -m pip install flask PyJWT PyYAML --quiet

:: Get IP
for /f "tokens=2 delims=:" %%i in ('ipconfig ^| findstr /i "IPv4"') do (
  set LOCAL_IP=%%i
  goto :found_ip
)
:found_ip
set LOCAL_IP=%LOCAL_IP: =%

:: Kill old server
taskkill /f /im python.exe /fi "WINDOWTITLE eq SocietyPro*" >nul 2>&1

:: Start server
echo [..] Starting backend...
set DB_PATH=%~dp0societypro.db
set CONFIG_PATH=%~dp0config.yaml
cd /d "%~dp0backend"
start "SocietyPro Backend" python app.py

timeout /t 4 /nobreak >nul

echo.
echo  ╔══════════════════════════════════════════════════╗
echo  ║              SocietyPro is LIVE! 🎉              ║
echo  ╠══════════════════════════════════════════════════╣
echo  ║                                                  ║
echo  ║  Web App:   http://localhost:5000                ║
echo  ║  Phone:     http://%LOCAL_IP%:5000         ║
echo  ║                                                  ║
echo  ║  Demo Logins (OTP in server window):             ║
echo  ║    9999000000  Super Admin                       ║
echo  ║    9999000001  Society Admin                     ║
echo  ║    9999000002  Owner  (Flat A-101)               ║
echo  ║    9999000006  Tenant (Flat A-201)               ║
echo  ║    9999000008  Guard  (Main Gate)                ║
echo  ║                                                  ║
echo  ╚══════════════════════════════════════════════════╝
echo.

:: Patch mobile URL
if exist "%~dp0mobile\src\api\client.ts" (
  powershell -Command "(Get-Content '%~dp0mobile\src\api\client.ts') -replace \"const MANUAL_URL = ''\", \"const MANUAL_URL = 'http://%LOCAL_IP%:5000'\" | Set-Content '%~dp0mobile\src\api\client.ts'"
  echo [OK] Mobile API URL set to http://%LOCAL_IP%:5000
  echo      Now run:  cd mobile ^&^& npm install ^&^& npx expo start --lan
)

echo.
echo Open http://localhost:5000 in your browser to test the web app.
echo The server window shows all OTPs as you login.
echo.
pause
