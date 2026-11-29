"""Tauri Desktop Python Sidecar API (127.0.0.1:8765 — 100% Local-First).

Exposes:
  - /health
  - /desktop/sync             (Offline DuckDB -> Cloud AI Core delta sync)
  - /desktop/drone/process    (Local GeoTIFF -> NDVI orthomosaic processing)
  - /desktop/erp/import-xml   (1C:Buxgalteriya / Didox / Soliq XML invoice audit)
  - /desktop/local-ai/query   (Air-gapped Ollama / NVIDIA Nemotron Nano)
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

WORKER_DIR = Path(__file__).resolve().parent
if str(WORKER_DIR) not in sys.path:
    sys.path.insert(0, str(WORKER_DIR))

from drone_geotiff_processor import process_drone_geotiff_to_ndvi
from erp_1c_didox_bridge import parse_didox_1c_xml
from local_ollama_ai import check_local_ollama_status, query_local_ai
from offline_db import OfflineAgroDesktopDB

app = FastAPI(title="TERRA-MIND AI Desktop Python Sidecar", version="0.5.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

offline_db = OfflineAgroDesktopDB()


class DroneProcessRequest(BaseModel):
    input_tif: str
    output_ndvi_tif: str
    parcel_id: str = "UZ-OLTIARIQ-04"


class DidoxXmlRequest(BaseModel):
    xml_content: str


class LocalAIRequest(BaseModel):
    prompt: str
    model: str | None = None


@app.get("/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "mode": "LOCAL_OFFLINE_SIDECAR",
        "duckdb_path": str(offline_db.db_path),
        "ollama": check_local_ollama_status(),
    }


@app.post("/desktop/sync")
def trigger_cloud_sync(cloud_api_base: str = "http://localhost:8000") -> dict[str, Any]:
    return offline_db.sync_to_ai_core(api_base=cloud_api_base)


@app.post("/desktop/drone/process")
def process_drone(req: DroneProcessRequest) -> dict[str, Any]:
    res = process_drone_geotiff_to_ndvi(req.input_tif, req.output_ndvi_tif)
    offline_db.queue_drone_tile(
        tile_id=Path(req.output_ndvi_tif).stem,
        parcel_id=req.parcel_id,
        file_path=req.output_ndvi_tif,
        ndvi_local=res["mean_ndvi"],
    )
    return res


@app.post("/desktop/erp/import-xml")
def import_didox_xml(req: DidoxXmlRequest) -> dict[str, Any]:
    audit = parse_didox_1c_xml(req.xml_content)
    offline_db.record_1c_expense(
        entry_id=audit["invoice_number"],
        parcel_id=audit["parcel_id"],
        category="Didox_1C_Invoice",
        amount_usd=audit["grand_total_usd"],
    )
    return audit


@app.post("/desktop/local-ai/query")
def local_ai(req: LocalAIRequest) -> dict[str, Any]:
    return query_local_ai(req.prompt, model=req.model)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8765)
