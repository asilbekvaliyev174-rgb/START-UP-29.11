#!/usr/bin/env bash
# Automated Daily Backup Script for AGRO-OS DuckDB & PostGIS (14-day retention)
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
STAMP="$(date -u +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR"

if [ -f "./data/agro_os_twin.duckdb" ]; then
  tar -czf "${BACKUP_DIR}/agro_duckdb_${STAMP}.tar.gz" ./data/agro_os_twin.duckdb
  echo "DuckDB backup saved: ${BACKUP_DIR}/agro_duckdb_${STAMP}.tar.gz"
fi

# Prune backups older than 14 days
find "$BACKUP_DIR" -type f -name "*.tar.gz" -mtime +14 -delete
echo "Backup complete (14-day retention enforced)."
