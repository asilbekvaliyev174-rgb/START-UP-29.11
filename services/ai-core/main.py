"""FastAPI Entrypoint for TERRA-MIND AI (AGRO-OS GLOBAL) AI Core.

Unified API for Web (Next.js), Desktop (Tauri/DuckDB), and Mobile (Expo) clients.
"""

from __future__ import annotations

import os
import sys
from pathlib import Path
from typing import Any, Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Ensure local ai-core modules resolve regardless of working directory
CURRENT_DIR = Path(__file__).resolve().parent
if str(CURRENT_DIR) not in sys.path:
    sys.path.insert(0, str(CURRENT_DIR))

from geo_engine import DigitalTwinStore
from model_router import NemotronModelRouter, TaskComplexity
from orchestrator import AgroOSOrchestrator
from satellite_connector import fetch_agro_weather_et0, fetch_sentinel2_scene

app = FastAPI(
    title="TERRA-MIND AI (AGRO-OS GLOBAL) — AI Core",
    description="Geo-Financial Digital Twin & Autonomous NVIDIA Nemotron Multi-Agent API",
    version="0.2.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

router_service = NemotronModelRouter()
twin_store = DigitalTwinStore()
orchestrator = AgroOSOrchestrator(router=router_service, store=twin_store)


class TestLLMRequest(BaseModel):
    prompt: str = Field(
        default="Give a 2-sentence overview of how NDVI satellite telemetry improves farm credit scoring in TERRA-MIND AI."
    )
    tier: Literal["fast", "reasoning", "vision"] | None = None
    max_tokens: int = Field(default=250, ge=16, le=2048)


class DigitalTwinAnalyzeRequest(BaseModel):
    parcel_id: str = Field(default="UZ-FERG-042")
    region: str = Field(default="Fergana")
    crop_type: str = Field(default="Winter Wheat")
    area_ha: float = Field(default=50.0, gt=0)
    ndvi_mean: float = Field(default=0.39, ge=-1.0, le=1.0)
    ndwi_mean: float = Field(default=-0.11, ge=-1.0, le=1.0)
    market_price_usd_t: float = Field(default=340.0, gt=0)
    baseline_yield_t_ha: float = Field(default=5.4, gt=0)
    farmer_question: str = Field(
        default="What is the highest-ROI irrigation & nutrient action for this parcel?"
    )
    image_url: str | None = None
    mode: Literal["farmer", "ministry"] = "farmer"
    use_llm: bool = True


class LiveSatelliteAnalyzeRequest(BaseModel):
    parcel_id: str = Field(default="UZ-FERG-LIVE-01")
    region: str = Field(default="Fergana Valley")
    lat: float = Field(default=40.3864, ge=-90.0, le=90.0)
    lon: float = Field(default=71.7864, ge=-180.0, le=180.0)
    crop_type: str = Field(default="Winter Wheat")
    area_ha: float = Field(default=50.0, gt=0)
    market_price_usd_t: float = Field(default=340.0, gt=0)
    baseline_yield_t_ha: float = Field(default=5.4, gt=0)
    farmer_question: str = Field(
        default="Analyze live Sentinel-2 NDVI/NDWI, Virtual IoT, Pareto Council, and Bank Credit Score."
    )
    mode: Literal["farmer", "ministry", "bank"] = "farmer"
    proposed_substance: str = Field(default="potassium_nitrate")
    proposed_dose_per_ha: float = Field(default=10.0)
    days_to_harvest: int = Field(default=45, ge=0)
    use_llm: bool = True


@app.get("/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "TERRA-MIND AI (AGRO-OS GLOBAL) AI Core",
        "version": "0.3.0-deeptech",
        "engines": [
            "causal_digital_twin_fao56",
            "zero_hardware_virtual_iot",
            "pareto_game_theory_council",
            "agro_fintech_scoring_insurance",
            "deterministic_symbolic_guardrails",
        ],
        "skills_loaded": sorted(orchestrator.skills.keys()),
        "router": router_service.describe_routes(),
    }


@app.get("/api/v1/models")
def list_models() -> dict[str, Any]:
    return router_service.describe_routes()


@app.post("/api/v1/test-llm")
def test_llm(req: TestLLMRequest) -> dict[str, Any]:
    try:
        prefer = TaskComplexity(req.tier) if req.tier else None
        return router_service.invoke(
            req.prompt, prefer=prefer, max_tokens=req.max_tokens
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@app.post("/api/v1/digital-twin/analyze")
def analyze_digital_twin(req: DigitalTwinAnalyzeRequest) -> dict[str, Any]:
    try:
        result = orchestrator.run(req.model_dump())
        return dict(result)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/api/v1/satellite/live-analyze")
@app.post("/api/v1/deeptech/full-council")
def live_satellite_analyze(req: LiveSatelliteAnalyzeRequest) -> dict[str, Any]:
    """Run all 5 DeepTech Physical AI engines with live ESA Sentinel-2 + Open-Meteo ET0."""
    try:
        sat = fetch_sentinel2_scene(req.lat, req.lon)
        wx = fetch_agro_weather_et0(req.lat, req.lon)
        ndvi_val = sat["ndvi_live"] if sat.get("ndvi_live") is not None else 0.35
        ndwi_val = sat["ndwi_live"] if sat.get("ndwi_live") is not None else -0.05

        payload = {
            "parcel_id": req.parcel_id,
            "region": req.region,
            "lat": req.lat,
            "lon": req.lon,
            "crop_type": req.crop_type,
            "area_ha": req.area_ha,
            "ndvi_mean": ndvi_val,
            "ndwi_mean": ndwi_val,
            "market_price_usd_t": req.market_price_usd_t,
            "baseline_yield_t_ha": req.baseline_yield_t_ha,
            "farmer_question": req.farmer_question,
            "mode": req.mode,
            "proposed_substance": req.proposed_substance,
            "proposed_dose_per_ha": req.proposed_dose_per_ha,
            "days_to_harvest": req.days_to_harvest,
            "use_llm": req.use_llm,
            "satellite_meta": sat,
            "weather_et0": wx,
        }
        result = orchestrator.run(payload)
        return dict(result)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.get("/api/v1/govtech/summary")
def govtech_summary() -> dict[str, Any]:
    return {
        "platform": "TERRA-MIND AI (AGRO-OS GLOBAL)",
        "mode": "ministry_govtech",
        "telemetry": twin_store.get_govtech_summary(),
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host=os.getenv("AI_CORE_HOST", "0.0.0.0"),
        port=int(os.getenv("AI_CORE_PORT", "8000")),
        reload=False,
    )
