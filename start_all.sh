#!/usr/bin/env bash
# One-Click Local Launcher for TERRA-MIND AI (AGRO-OS GLOBAL) — Auto-opens browser
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
echo "TERRA-MIND AI (AGRO-OS GLOBAL) ishga tushirilmoqda..."

"$ROOT_DIR/.venv/bin/python" "$ROOT_DIR/services/api-gateway/gateway.py" &
GW_PID=$!

(
  cd "$ROOT_DIR/apps/web"
  NEXT_PUBLIC_AI_CORE_URL=http://localhost:8080 npm run start
) &
WEB_PID=$!

sleep 4
if command -v open >/dev/null 2>&1; then
  open "http://localhost:3000/ministry-demo"
elif command -v xdg-open >/dev/null 2>&1; then
  xdg-open "http://localhost:3000/ministry-demo" >/dev/null 2>&1 || true
fi

echo "Tizim ishga tushdi! (To'xtatish uchun Ctrl+C bosing)"
trap 'kill $GW_PID $WEB_PID 2>/dev/null || true' EXIT
wait
