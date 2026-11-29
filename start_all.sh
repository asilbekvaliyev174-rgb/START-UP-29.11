#!/usr/bin/env bash
# One-command launcher for TERRA-MIND AI (AGRO-OS GLOBAL) on Linux / macOS
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
echo "Starting TERRA-MIND AI (AGRO-OS GLOBAL)..."

# 1. Start Unified API Gateway (REST + WebSocket + AI Core) on port 8080
"$ROOT_DIR/.venv/bin/python" "$ROOT_DIR/services/api-gateway/gateway.py" &
GW_PID=$!

# 2. Start Next.js Web Platform on port 3000
cd "$ROOT_DIR/apps/web"
NEXT_PUBLIC_AI_CORE_URL=http://localhost:8080 npm run dev &
WEB_PID=$!

echo "API Gateway running: http://localhost:8080 (PID $GW_PID)"
echo "Web Dashboard running: http://localhost:3000 (PID $WEB_PID)"
trap 'kill $GW_PID $WEB_PID 2>/dev/null || true' EXIT
wait
