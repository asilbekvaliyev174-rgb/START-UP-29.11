@echo off
REM One-command launcher for TERRA-MIND AI (AGRO-OS GLOBAL) on Windows
echo Starting TERRA-MIND AI (AGRO-OS GLOBAL)...

start "AGRO-OS API Gateway" cmd /k ".venv\Scripts\python.exe services\api-gateway\gateway.py"
cd apps\web
set NEXT_PUBLIC_AI_CORE_URL=http://localhost:8080
start "AGRO-OS Web Platform" cmd /k "npm run dev"

echo API Gateway: http://localhost:8080
echo Web Dashboard: http://localhost:3000
