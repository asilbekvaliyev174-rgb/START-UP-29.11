#!/usr/bin/env bash
# Bundles python_worker/sidecar_api.py into a standalone Tauri externalBin executable
set -euo pipefail

TRIPLE=$(rustc -vV | awk '/host:/ {print $2}')
OUT_DIR="src-tauri/binaries"
mkdir -p "$OUT_DIR"

pyinstaller --onefile --name "agro-python-sidecar-${TRIPLE}" \
  --distpath "$OUT_DIR" \
  python_worker/sidecar_api.py

echo "Built Tauri sidecar binary: ${OUT_DIR}/agro-python-sidecar-${TRIPLE}"
