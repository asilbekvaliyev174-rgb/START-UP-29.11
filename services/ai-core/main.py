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

app = FastAPI(
    title="TERRA-MIND AI (AGRO-OS GLOBAL) — AI Core",
    description="Geo-Financial Digital Twin & Autonomous NVIDIA Nemotron Multi-Agent API",
    version="0.1.0",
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


@app.get("/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "TERRA-MIND AI (AGRO-OS GLOBAL) AI Core",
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
