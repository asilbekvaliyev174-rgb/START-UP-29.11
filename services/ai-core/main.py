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

# Ensure local ai-core, uzbekistan-govtech, and agro-verticals modules resolve
CURRENT_DIR = Path(__file__).resolve().parent
UZ_GOVTECH_DIR = CURRENT_DIR.parent / "uzbekistan-govtech"
VERTICALS_DIR = CURRENT_DIR.parent / "agro-verticals"
for p in (str(CURRENT_DIR), str(UZ_GOVTECH_DIR), str(VERTICALS_DIR)):
    if p not in sys.path:
        sys.path.insert(0, p)

from carbon_traceability_engine import generate_carbon_and_traceability_passport
from cooperative_aggregator import aggregate_cluster_export_lot, aggregate_group_buy_order
from geo_engine import DigitalTwinStore
from livestock_engine import optimize_livestock_ration
from model_router import NemotronModelRouter, TaskComplexity
from orchard_greenhouse_engine import compute_greenhouse_and_orchard_control
from orchestrator import AgroOSOrchestrator
from satellite_connector import fetch_agro_weather_et0, fetch_sentinel2_scene
from subsidy_autopilot import evaluate_uzbekistan_subsidies
from uzbek_voice_assistant import UzbekistanGovTechLedger, parse_uzbek_voice_message
from water_quota_engine import FarmWaterRequest, compute_siu_water_schedule

app = FastAPI(
    title="TERRA-MIND AI (AGRO-OS GLOBAL) — AI Core, Verticals & GovTech",
    description="Geo-Financial Digital Twin, NVIDIA Nemotron Multi-Agent Council, Agro-Verticals & National GovTech API",
    version="0.5.0-global-os",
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
uz_ledger = UzbekistanGovTechLedger()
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


class SubsidyAutopilotRequest(BaseModel):
    farm_name: str = "Oltiariq Zamin Bog'lari FX"
    inn: str = "309845112"
    district: str = "Oltiariq tumani (Farg'ona)"
    parcel_id: str = "UZ-OLTIARIQ-04"
    area_ha: float = Field(default=50.0, gt=0)
    crop_type: str = "Uzumzor va G'alla"
    ndvi_live: float = 0.38
    ndwi_live: float = -0.14
    salinity_ec_dsm: float = 4.2
    has_drip_plan: bool = True
    has_laser_leveling_plan: bool = True
    tax_debt_uzs: float = 0.0


class WaterQuotaFarmInput(BaseModel):
    farm_id: str
    farm_name: str
    area_ha: float
    crop_type: str
    ndwi_live: float


class WaterQuotaRequest(BaseModel):
    district: str = "Oltiariq tumani (Farg'ona)"
    siu_name: str = "Oltiariq-Quva SIU #3"
    canal_available_m3: float = 120_000.0
    canal_flow_l_s: float = 280.0
    farms: list[WaterQuotaFarmInput]


class GroupBuyRequest(BaseModel):
    district: str = "Oltiariq tumani (Farg'ona)"
    product_name: str = "Ammiakli selitra (Maxam-Chirchiq)"
    retail_price_uzs_per_ton: float = 4_200_000.0
    farmer_orders: list[dict[str, Any]]


class ClusterExportRequest(BaseModel):
    district: str = "Oltiariq tumani (Farg'ona)"
    crop_type: str = "Oltiariq Rizamat uzumi"
    target_market: str = "EU / BAA (Dubai)"
    domestic_price_usd_t: float = 700.0
    export_fob_price_usd_t: float = 1_250.0
    farmer_lots: list[dict[str, Any]]


class UzbekVoiceRequest(BaseModel):
    transcript_uz: str
    district: str = "Oltiariq tumani (Farg'ona)"
    farm_name: str = "Oltiariq Zamin Bog'lari FX"


@app.get("/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "TERRA-MIND AI (AGRO-OS GLOBAL) AI Core",
        "version": "0.4.0-uzbekistan-govtech",
        "engines": [
            "causal_digital_twin_fao56",
            "zero_hardware_virtual_iot",
            "pareto_game_theory_council",
            "agro_fintech_scoring_insurance",
            "deterministic_symbolic_guardrails",
            "uz_subsidy_autopilot",
            "uz_siu_water_quota",
            "uz_cooperative_b2b_exchange",
            "uz_voice_agronomist_1c",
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


@app.post("/api/v1/uz/subsidy-autopilot")
def uz_subsidy_autopilot(req: SubsidyAutopilotRequest) -> dict[str, Any]:
    return evaluate_uzbekistan_subsidies(**req.model_dump())


@app.post("/api/v1/uz/water-quota")
def uz_water_quota(req: WaterQuotaRequest) -> dict[str, Any]:
    farms = [FarmWaterRequest(**f.model_dump()) for f in req.farms]
    return compute_siu_water_schedule(
        district=req.district,
        siu_name=req.siu_name,
        canal_available_m3=req.canal_available_m3,
        canal_flow_l_s=req.canal_flow_l_s,
        farms=farms,
    )


@app.post("/api/v1/uz/cooperative/group-buy")
def uz_group_buy(req: GroupBuyRequest) -> dict[str, Any]:
    return aggregate_group_buy_order(**req.model_dump())


@app.post("/api/v1/uz/cooperative/export-lot")
def uz_export_lot(req: ClusterExportRequest) -> dict[str, Any]:
    return aggregate_cluster_export_lot(**req.model_dump())


@app.post("/api/v1/uz/voice-assistant")
def uz_voice_assistant(req: UzbekVoiceRequest) -> dict[str, Any]:
    return parse_uzbek_voice_message(
        transcript_uz=req.transcript_uz,
        district=req.district,
        farm_name=req.farm_name,
        ledger=uz_ledger,
    )


@app.get("/api/v1/uz/district-dashboard/{district}")
def uz_district_dashboard(district: str) -> dict[str, Any]:
    return {
        "platform": "TERRA-MIND AI (AGRO-OS O'ZBEKISTON)",
        "district_telemetry": uz_ledger.get_district_dashboard(district),
        "global_twin_telemetry": twin_store.get_govtech_summary(),
    }


class LivestockRationRequest(BaseModel):
    farm_name: str = "Toshkent Sut Chorva Klasteri"
    herd_size: int = Field(default=120, gt=0)
    animal_type: str = "dairy_cow"
    avg_weight_kg: float = 600.0
    daily_milk_yield_l: float = 28.0


class GreenhouseOrchardRequest(BaseModel):
    facility_name: str = "Samarqand Smart Issiqxona & Intensiv Bog'"
    facility_type: str = "greenhouse"
    temp_c: float = 24.0
    rh_pct: float = 68.0
    co2_ppm: float = 620.0
    forecast_min_temp_c: float = -0.5
    fruit_brix: float = 17.5
    fruit_caliber_mm: float = 26.0


class CarbonPassportRequest(BaseModel):
    farm_name: str = "Oltiariq Zamin Bog'lari FX"
    parcel_id: str = "UZ-OLTIARIQ-04"
    crop_type: str = "Oltiariq Rizamat uzumi"
    area_ha: float = 50.0
    lot_weight_tons: float = 22.0
    uses_drip_irrigation: bool = True
    uses_no_till_organic: bool = True
    diesel_used_liters: float = 2_550.0


@app.post("/api/v1/verticals/livestock/ration")
def vertical_livestock_ration(req: LivestockRationRequest) -> dict[str, Any]:
    return optimize_livestock_ration(**req.model_dump())


@app.post("/api/v1/verticals/greenhouse-orchard/climate")
def vertical_greenhouse_orchard(req: GreenhouseOrchardRequest) -> dict[str, Any]:
    return compute_greenhouse_and_orchard_control(**req.model_dump())


@app.post("/api/v1/verticals/carbon-traceability/passport")
def vertical_carbon_passport(req: CarbonPassportRequest) -> dict[str, Any]:
    return generate_carbon_and_traceability_passport(**req.model_dump())


class FiveAgentCouncilRequest(BaseModel):
    farm_name: str = "Oltiariq Zamin Bog'lari FX"
    inn: str = "309845112"
    district: str = "Oltiariq tumani"
    region: str = "Farg'ona viloyati"
    parcel_id: str = "UZ-OLTIARIQ-04"
    lat: float = 40.3864
    lon: float = 71.7864
    area_ha: float = 50.0
    crop_type: str = "Uzumzor va G'alla"
    sector: str = "crops"
    symptom_or_query: str = "Barglarda sariq dog' paydo bo'lyapti"
    herd_size: int = 40
    use_llm: bool = False


@app.post("/api/v1/agents/run-5-council")
def run_five_agent_council(req: FiveAgentCouncilRequest) -> dict[str, Any]:
    """Execute all 5 named autonomous AI agents sequentially and return unified output."""
    from agents import (
        Agent_Agro_Financier,
        Agent_Global_Exporter,
        Agent_Ministry_Analyst,
        Agent_Multisector_Agronomist,
        Agent_Satellite_Geo,
    )

    geo_out = Agent_Satellite_Geo().analyze_contour(
        parcel_id=req.parcel_id,
        lat=req.lat,
        lon=req.lon,
        area_ha=req.area_ha,
        crop_type=req.crop_type,
    )
    ndvi = geo_out["sentinel2_live"].get("ndvi_live") or 0.38
    ndwi = geo_out["sentinel2_live"].get("ndwi_live") or -0.10
    ec = geo_out["virtual_iot_10m"]["virtual_soil_salinity_ec_dsm"]

    agro_out = Agent_Multisector_Agronomist(router=router_service).diagnose_and_prescribe(
        sector=req.sector,
        symptom_or_query=req.symptom_or_query,
        use_llm=req.use_llm,
    )
    fin_out = Agent_Agro_Financier().evaluate_farm_finance(
        farm_name=req.farm_name,
        inn=req.inn,
        district=req.district,
        parcel_id=req.parcel_id,
        area_ha=req.area_ha,
        crop_type=req.crop_type,
        ndvi_live=ndvi,
        ndwi_live=ndwi,
        salinity_ec_dsm=ec,
        herd_size=req.herd_size,
    )
    ministry_out = Agent_Ministry_Analyst(
        twin_store=twin_store, uz_ledger=uz_ledger
    ).generate_regional_brief(district=req.district, region=req.region)
    export_out = Agent_Global_Exporter().certify_export_lot(
        farm_name=req.farm_name,
        parcel_id=req.parcel_id,
        crop_type=req.crop_type,
        area_ha=req.area_ha,
    )

    return {
        "router_config": router_service.describe_routes(),
        "Agent_Satellite_Geo": geo_out,
        "Agent_Multisector_Agronomist": agro_out,
        "Agent_Agro_Financier": fin_out,
        "Agent_Ministry_Analyst": ministry_out,
        "Agent_Global_Exporter": export_out,
    }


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
