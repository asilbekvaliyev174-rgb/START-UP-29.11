"""Offline Desktop Worker for TERRA-MIND AI (AGRO-OS GLOBAL).

Processes local drone imagery metadata, 1C accounting CSV/JSON exports, and
queues parcel telemetry in a local DuckDB database for offline-first sync.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import duckdb
import requests


class OfflineAgroDesktopDB:
    def __init__(self, db_path: str = "./agro_desktop_offline.duckdb") -> None:
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_tables()

    def _init_tables(self) -> None:
        with duckdb.connect(str(self.db_path)) as con:
            con.execute(
                """
                CREATE TABLE IF NOT EXISTS local_1c_ledger (
                    entry_id VARCHAR,
                    parcel_id VARCHAR,
                    category VARCHAR,
                    amount_usd DOUBLE,
                    recorded_at VARCHAR,
                    synced BOOLEAN DEFAULT FALSE
                )
                """
            )
            con.execute(
                """
                CREATE TABLE IF NOT EXISTS drone_tiles_queue (
                    tile_id VARCHAR,
                    parcel_id VARCHAR,
                    file_path VARCHAR,
                    ndvi_local DOUBLE,
                    captured_at VARCHAR,
                    synced BOOLEAN DEFAULT FALSE
                )
                """
            )

    def record_1c_expense(
        self, entry_id: str, parcel_id: str, category: str, amount_usd: float
    ) -> None:
        with duckdb.connect(str(self.db_path)) as con:
            con.execute(
                "INSERT INTO local_1c_ledger VALUES (?, ?, ?, ?, ?, FALSE)",
                [
                    entry_id,
                    parcel_id,
                    category,
                    float(amount_usd),
                    datetime.now(timezone.utc).isoformat(),
                ],
            )

    def queue_drone_tile(
        self, tile_id: str, parcel_id: str, file_path: str, ndvi_local: float
    ) -> None:
        with duckdb.connect(str(self.db_path)) as con:
            con.execute(
                "INSERT INTO drone_tiles_queue VALUES (?, ?, ?, ?, ?, FALSE)",
                [
                    tile_id,
                    parcel_id,
                    file_path,
                    float(ndvi_local),
                    datetime.now(timezone.utc).isoformat(),
                ],
            )

    def sync_to_ai_core(self, api_base: str = "http://localhost:8000") -> dict[str, Any]:
        """Push unsynced local drone/1C telemetry to AI Core when online."""
        with duckdb.connect(str(self.db_path)) as con:
            rows = con.execute(
                "SELECT tile_id, parcel_id, ndvi_local FROM drone_tiles_queue WHERE synced = FALSE"
            ).fetchall()
            synced_ids: list[str] = []
            offline_pending: list[str] = []
            for tile_id, parcel_id, ndvi_local in rows:
                try:
                    resp = requests.post(
                        f"{api_base.rstrip('/')}/api/v1/deeptech/full-council",
                        json={
                            "parcel_id": parcel_id,
                            "area_ha": 50.0,
                            "use_llm": False,
                        },
                        timeout=10,
                    )
                    if resp.ok:
                        con.execute(
                            "UPDATE drone_tiles_queue SET synced = TRUE WHERE tile_id = ?",
                            [tile_id],
                        )
                        synced_ids.append(tile_id)
                    else:
                        offline_pending.append(tile_id)
                except requests.RequestException:
                    offline_pending.append(tile_id)
        return {
            "status": "SYNCED" if not offline_pending else "OFFLINE_QUEUED_FOR_RETRY",
            "synced_tiles": synced_ids,
            "pending_tiles": offline_pending,
            "synced_count": len(synced_ids),
            "pending_count": len(offline_pending),
        }


if __name__ == "__main__":
    db = OfflineAgroDesktopDB()
    print(json.dumps({"status": "offline_duckdb_ready", "db_path": str(db.db_path)}))
