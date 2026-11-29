@echo off
title TERRA-MIND AI (AGRO-OS GLOBAL) — One-Click Launcher
echo ============================================================
echo   TERRA-MIND AI (AGRO-OS GLOBAL) ishga tushirilmoqda...
echo ============================================================

cd /d "%~dp0"

REM 1. Unified API Gateway (REST + WebSocket + AI Core)
if exist ".venv\Scripts\python.exe" (
    start "AGRO-OS API Gateway (8080)" /min cmd /c ".venv\Scripts\python.exe services\api-gateway\gateway.py"
) else (
    start "AGRO-OS API Gateway (8080)" /min cmd /c "python services\api-gateway\gateway.py"
)

REM 2. Next.js Web Platform (Port 3000)
start "AGRO-OS Web Platform (3000)" /min cmd /c "cd /d %~dp0apps\web && set NEXT_PUBLIC_AI_CORE_URL=http://localhost:8080 && npm run start"

REM 3. Wait 4 seconds and automatically open browser!
timeout /t 4 /nobreak >nul
start "" "http://localhost:3000/ministry-demo"
echo Sayt brauzerda avtomatik ochildi!
