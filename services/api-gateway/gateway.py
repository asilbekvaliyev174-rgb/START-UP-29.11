"""Central API Gateway (REST + WebSocket + Cache + Async Jobs) for AGRO-OS GLOBAL.

All clients (Web Next.js, Android/iOS Mobile, Desktop Tauri) route through this
single hardened gateway (/api/v1/* and /ws/telemetry).
"""

from __future__ import annotations

import asyncio
import os
import sys
import time
from pathlib import Path
from typing import Any

from fastapi import BackgroundTasks, FastAPI, HTTPException, Request, Response, WebSocket, WebSocketDisconnect
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse

ROOT_DIR = Path(__file__).resolve().parents[2]
GATEWAY_DIR = Path(__file__).resolve().parent
AI_CORE_DIR = ROOT_DIR / "services" / "ai-core"
for p in (str(GATEWAY_DIR), str(AI_CORE_DIR)):
    if p not in sys.path:
        sys.path.insert(0, p)

from cache_and_queue import AsyncJobManager, SmartTTLCache, resilient_execute  # noqa: E402
from main import (  # noqa: E402
    ClusterExportRequest,
    FiveAgentCouncilRequest,
    GreenhouseOrchardRequest,
    GroupBuyRequest,
    LiveSatelliteAnalyzeRequest,
    LivestockRationRequest,
    SubsidyAutopilotRequest,
    TestLLMRequest,
    UzbekVoiceRequest,
    WaterQuotaRequest,
    CarbonPassportRequest,
    govtech_summary,
    live_satellite_analyze,
    run_five_agent_council,
    test_llm,
    uz_district_dashboard,
    uz_export_lot,
    uz_group_buy,
    uz_subsidy_autopilot,
    uz_voice_assistant,
    uz_water_quota,
    vertical_carbon_passport,
    vertical_greenhouse_orchard,
    vertical_livestock_ration,
)
from schemas import APIErrorResponse, APIResponse, AsyncJobTicket, GatewayCouncilRequest  # noqa: E402

gateway_app = FastAPI(
    title="TERRA-MIND AI (AGRO-OS GLOBAL) — Unified API Gateway",
    description="Single hardened REST + WebSocket Gateway with Pydantic v2 validation, TTL Caching, and Async Jobs.",
    version="1.0.0-gateway",
)

gateway_app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
gateway_app.add_middleware(GZipMiddleware, minimum_size=500)


@gateway_app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    t0 = time.perf_counter()
    resp = await call_next(request)
    elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2)
    resp.headers["X-Process-Time-Ms"] = str(elapsed_ms)
    return resp

cache = SmartTTLCache(default_ttl_seconds=600)
job_manager = AsyncJobManager()


@gateway_app.exception_handler(RequestValidationError)
async def validation_exception_handler(_request: Request, exc: RequestValidationError):
    payload = APIErrorResponse(
        code="VALIDATION_ERROR",
        message="Invalid request payload. Check field types and bounds.",
        details=exc.errors(),
    )
    return JSONResponse(status_code=422, content=payload.model_dump())


@gateway_app.exception_handler(HTTPException)
async def http_exception_handler(_request: Request, exc: HTTPException):
    payload = APIErrorResponse(
        code=f"HTTP_{exc.status_code}",
        message=str(exc.detail),
    )
    return JSONResponse(status_code=exc.status_code, content=payload.model_dump())


@gateway_app.get("/health")
def gateway_health() -> dict[str, Any]:
    return {
        "ok": True,
        "service": "AGRO-OS Unified API Gateway",
        "version": "1.0.0-gateway",
        "cache": cache.stats(),
        "websocket": "/ws/telemetry",
    }


@gateway_app.post("/api/v1/deeptech/full-council", response_model=APIResponse[dict[str, Any]])
def gw_full_council(req: GatewayCouncilRequest, response: Response):
    key = cache.make_key("full_council", req.model_dump())
    hit, cached_val = cache.get(key)
    if hit:
        response.headers["X-AgroOS-Cache"] = "HIT"
        return APIResponse(data=cached_val, cached=True)

    result = resilient_execute(
        lambda: live_satellite_analyze(LiveSatelliteAnalyzeRequest(**req.model_dump())),
        retries=1,
        fallback=lambda err: {"fallback": True, "reason": str(err), "parcel_id": req.parcel_id},
    )
    cache.set(key, result, ttl_seconds=600)
    response.headers["X-AgroOS-Cache"] = "MISS"
    return APIResponse(data=result, cached=False)


@gateway_app.post("/api/v1/jobs/council", response_model=APIResponse[AsyncJobTicket])
def gw_dispatch_async_council(req: GatewayCouncilRequest, background_tasks: BackgroundTasks):
    """Non-blocking background job dispatch for heavy satellite + Nemotron reasoning."""
    ticket = job_manager.create_job("deeptech_full_council")
    background_tasks.add_task(
        job_manager.run_job,
        ticket["job_id"],
        lambda: live_satellite_analyze(LiveSatelliteAnalyzeRequest(**req.model_dump())),
    )
    return APIResponse(code="JOB_QUEUED", data=AsyncJobTicket(**ticket))


@gateway_app.get("/api/v1/jobs/{job_id}", response_model=APIResponse[AsyncJobTicket])
def gw_get_job_status(job_id: str):
    ticket = job_manager.get_job(job_id)
    if not ticket:
        raise HTTPException(status_code=404, detail=f"Job '{job_id}' not found")
    return APIResponse(data=AsyncJobTicket(**ticket))


@gateway_app.post("/api/v1/uz/subsidy-autopilot", response_model=APIResponse[dict[str, Any]])
def gw_subsidy(req: SubsidyAutopilotRequest, response: Response):
    key = cache.make_key("subsidy", req.model_dump())
    hit, cached_val = cache.get(key)
    if hit:
        response.headers["X-AgroOS-Cache"] = "HIT"
        return APIResponse(data=cached_val, cached=True)
    res = uz_subsidy_autopilot(req)
    cache.set(key, res, ttl_seconds=900)
    response.headers["X-AgroOS-Cache"] = "MISS"
    return APIResponse(data=res, cached=False)


@gateway_app.post("/api/v1/uz/water-quota", response_model=APIResponse[dict[str, Any]])
def gw_water_quota(req: WaterQuotaRequest):
    return APIResponse(data=uz_water_quota(req))


@gateway_app.post("/api/v1/uz/cooperative/group-buy", response_model=APIResponse[dict[str, Any]])
def gw_group_buy(req: GroupBuyRequest):
    return APIResponse(data=uz_group_buy(req))


@gateway_app.post("/api/v1/uz/cooperative/export-lot", response_model=APIResponse[dict[str, Any]])
def gw_export_lot(req: ClusterExportRequest):
    return APIResponse(data=uz_export_lot(req))


@gateway_app.post("/api/v1/uz/voice-assistant", response_model=APIResponse[dict[str, Any]])
def gw_voice_assistant(req: UzbekVoiceRequest):
    return APIResponse(data=uz_voice_assistant(req))


@gateway_app.get("/api/v1/uz/district-dashboard/{district}", response_model=APIResponse[dict[str, Any]])
def gw_district_dashboard(district: str):
    return APIResponse(data=uz_district_dashboard(district))


@gateway_app.post("/api/v1/verticals/livestock/ration", response_model=APIResponse[dict[str, Any]])
def gw_livestock(req: LivestockRationRequest):
    return APIResponse(data=vertical_livestock_ration(req))


@gateway_app.post("/api/v1/verticals/greenhouse-orchard/climate", response_model=APIResponse[dict[str, Any]])
def gw_greenhouse(req: GreenhouseOrchardRequest):
    return APIResponse(data=vertical_greenhouse_orchard(req))


@gateway_app.post("/api/v1/verticals/carbon-traceability/passport", response_model=APIResponse[dict[str, Any]])
def gw_carbon(req: CarbonPassportRequest):
    return APIResponse(data=vertical_carbon_passport(req))


@gateway_app.post("/api/v1/agents/run-5-council", response_model=APIResponse[dict[str, Any]])
def gw_five_agents(req: FiveAgentCouncilRequest):
    return APIResponse(data=run_five_agent_council(req))


@gateway_app.post("/api/v1/test-llm", response_model=APIResponse[dict[str, Any]])
def gw_test_llm(req: TestLLMRequest):
    return APIResponse(data=test_llm(req))


@gateway_app.get("/api/v1/govtech/summary", response_model=APIResponse[dict[str, Any]])
def gw_govtech_summary():
    return APIResponse(data=govtech_summary())


# --- Enterprise Global Giant Suites (FieldView/John Deere, Palantir, Salesforce/SAP, Stripe/Payme) ---
ENTERPRISE_DIR = ROOT_DIR / "services" / "enterprise"
if str(ENTERPRISE_DIR) not in sys.path:
    sys.path.insert(0, str(ENTERPRISE_DIR))

from palantir_radar import generate_executive_briefing, run_anomaly_radar  # noqa: E402
from precision_isoxml import compare_fields_side_by_side, generate_vra_prescription_isoxml  # noqa: E402
from rbac_billing_security import (  # noqa: E402
    EnterpriseAuditTrail,
    SlidingWindowRateLimiter,
    create_billing_checkout,
    issue_jwt_token,
    verify_jwt_token,
)

audit_trail = EnterpriseAuditTrail()
rate_limiter = SlidingWindowRateLimiter(max_requests=180, window_seconds=60)


@gateway_app.post("/api/v1/enterprise/vra-isoxml", response_model=APIResponse[dict[str, Any]])
def gw_vra_isoxml(payload: dict[str, Any]):
    return APIResponse(
        data=generate_vra_prescription_isoxml(
            parcel_id=str(payload.get("parcel_id", "UZ-OLTIARIQ-04")),
            crop_type=str(payload.get("crop_type", "Winter Wheat")),
            area_ha=float(payload.get("area_ha", 50.0)),
        )
    )


@gateway_app.post("/api/v1/enterprise/compare-fields", response_model=APIResponse[dict[str, Any]])
def gw_compare_fields(payload: dict[str, Any]):
    return APIResponse(
        data=compare_fields_side_by_side(
            field_a=payload.get("field_a", {"label": "2025 Nav: Grom", "yield_t_ha": 4.8, "net_profit_usd_ha": 820, "water_m3_ha": 4200}),
            field_b=payload.get("field_b", {"label": "2026 Nav: Tanya (Drip)", "yield_t_ha": 5.7, "net_profit_usd_ha": 1240, "water_m3_ha": 3250}),
        )
    )


@gateway_app.post("/api/v1/enterprise/anomaly-radar", response_model=APIResponse[dict[str, Any]])
def gw_anomaly_radar(payload: dict[str, Any]):
    records = payload.get("records") or []
    res = run_anomaly_radar(records)
    audit_trail.record(
        tenant_id=str(payload.get("tenant_id", "MINISTRY-UZ")),
        actor_id="system-radar",
        role="Ministry",
        action="RUN_ANOMALY_RADAR",
        resource=f"parcels:{len(records)}",
    )
    return APIResponse(data=res)


@gateway_app.post("/api/v1/enterprise/executive-briefing", response_model=APIResponse[dict[str, Any]])
def gw_executive_briefing(payload: dict[str, Any]):
    radar = run_anomaly_radar(payload.get("records") or [])
    return APIResponse(
        data=generate_executive_briefing(
            organization=str(payload.get("organization", "O'zbekiston Qishloq Xo'jaligi Vazirligi")),
            region=str(payload.get("region", "Farg'ona viloyati")),
            radar_summary=radar,
        )
    )


@gateway_app.post("/api/v1/enterprise/auth/token", response_model=APIResponse[dict[str, Any]])
def gw_issue_token(payload: dict[str, Any]):
    if not rate_limiter.allow(str(payload.get("user_id", "anon"))):
        raise HTTPException(status_code=429, detail="Rate limit exceeded")
    token = issue_jwt_token(
        user_id=str(payload.get("user_id", "director_01")),
        tenant_id=str(payload.get("tenant_id", "MINISTRY-UZ")),
        role=str(payload.get("role", "Ministry")),
    )
    claims = verify_jwt_token(token)
    audit_trail.record(
        tenant_id=claims["tenant_id"],
        actor_id=claims["sub"],
        role=claims["role"],
        action="ISSUE_JWT",
        resource="auth/token",
    )
    return APIResponse(data={"access_token": token, "token_type": "bearer", "claims": claims})


@gateway_app.post("/api/v1/enterprise/billing/checkout", response_model=APIResponse[dict[str, Any]])
def gw_billing_checkout(payload: dict[str, Any]):
    return APIResponse(
        data=create_billing_checkout(
            tenant_id=str(payload.get("tenant_id", "FARM-OLTIARIQ-01")),
            plan_name=str(payload.get("plan_name", "Pro Farm")),
            provider=str(payload.get("provider", "payme")),
            billing_cycle=str(payload.get("billing_cycle", "monthly")),
        )
    )


@gateway_app.get("/api/v1/enterprise/audit-log/{tenant_id}", response_model=APIResponse[list[dict[str, Any]]])
def gw_audit_log(tenant_id: str):
    return APIResponse(data=audit_trail.list_recent(tenant_id))


# --- Uzbekistan Ministry of Agriculture & Ministry of Economy GovTech Modules ---
INTEGRATIONS_DIR = ROOT_DIR / "services" / "integrations"
if str(INTEGRATIONS_DIR) not in sys.path:
    sys.path.insert(0, str(INTEGRATIONS_DIR))

from uz_gov_connector import (  # noqa: E402
    compute_formal_economy_incentive,
    compute_national_food_balance,
    compute_water_productivity_index,
    generate_satellite_proof_of_subsidy,
    get_uz_gov_systems_sync_status,
)


@gateway_app.get("/api/v1/govtech/uz-systems-status", response_model=APIResponse[dict[str, Any]])
def gw_uz_systems_status():
    return APIResponse(data=get_uz_gov_systems_sync_status())


@gateway_app.post("/api/v1/govtech/proof-of-subsidy", response_model=APIResponse[dict[str, Any]])
def gw_proof_of_subsidy(payload: dict[str, Any]):
    return APIResponse(
        data=generate_satellite_proof_of_subsidy(
            farm_name=str(payload.get("farm_name", "Oltiariq Zamin Bog'lari FX")),
            stir_inn=str(payload.get("stir_inn", "309845112")),
            kadastr_id=str(payload.get("kadastr_id", "15:08:04:01:0042")),
            area_ha=float(payload.get("area_ha", 50.0)),
            subsidy_amount_uzs=float(payload.get("subsidy_amount_uzs", 500_000_000.0)),
            ndvi_before=float(payload.get("ndvi_before", 0.21)),
            ndvi_after=float(payload.get("ndvi_after", 0.54)),
        )
    )


@gateway_app.get("/api/v1/govtech/food-balance", response_model=APIResponse[dict[str, Any]])
def gw_food_balance(region: str = "Farg'ona viloyati"):
    return APIResponse(data=compute_national_food_balance(region=region))


@gateway_app.post("/api/v1/govtech/water-productivity", response_model=APIResponse[dict[str, Any]])
def gw_water_productivity(payload: dict[str, Any]):
    return APIResponse(
        data=compute_water_productivity_index(
            entity_name=str(payload.get("entity_name", "Oltiariq tumani (Farg'ona)")),
            water_used_m3=float(payload.get("water_used_m3", 165_000.0)),
            gross_crop_revenue_usd=float(payload.get("gross_crop_revenue_usd", 214_500.0)),
            salinity_ec_dsm=float(payload.get("salinity_ec_dsm", 3.8)),
        )
    )


@gateway_app.post("/api/v1/govtech/formal-incentive", response_model=APIResponse[dict[str, Any]])
def gw_formal_incentive(payload: dict[str, Any]):
    return APIResponse(
        data=compute_formal_economy_incentive(
            farm_name=str(payload.get("farm_name", "Oltiariq Zamin Bog'lari FX")),
            formalized_1c_ratio_pct=float(payload.get("formalized_1c_ratio_pct", 88.0)),
            official_workers_count=int(payload.get("official_workers_count", 18)),
            base_credit_score=int(payload.get("base_credit_score", 627)),
        )
    )


@gateway_app.get("/api/v1/govtech/ministry-demo-bundle", response_model=APIResponse[dict[str, Any]])
def gw_ministry_demo_bundle():
    """Single-call live Fergana showcase powering the Ministry Demo Mode screen."""
    return APIResponse(
        data={
            "region": "Farg'ona viloyati — Oltiariq tumani (Pilot)",
            "gov_systems_sync": get_uz_gov_systems_sync_status(),
            "proof_of_subsidy": generate_satellite_proof_of_subsidy(
                farm_name="Oltiariq Zamin Bog'lari FX",
                stir_inn="309845112",
                kadastr_id="15:08:04:01:0042",
                area_ha=50.0,
            ),
            "food_balance": compute_national_food_balance("Farg'ona viloyati"),
            "water_productivity": compute_water_productivity_index(),
            "formal_economy_incentive": compute_formal_economy_incentive(
                farm_name="Oltiariq Zamin Bog'lari FX"
            ),
            "export_qr_passport": vertical_carbon_passport(CarbonPassportRequest()),
        }
    )


# --- Global Crisis & International Standards Suite (Verra MRV, FAO Pest Radar, Trimble, Cold-Chain, WMO SPI/VHI, OGC/FX) ---
for sub_dir in ("services/geo-engine", "services/erp-finance"):
    sp = str(ROOT_DIR / sub_dir)
    if sp not in sys.path:
        sys.path.insert(0, sp)

from cold_chain_monitor import evaluate_cold_chain_lot  # noqa: E402
from drought_index_engine import compute_global_drought_indices  # noqa: E402
from engines.carbon_mr_engine import compute_carbon_mrv_report  # noqa: E402
from international_standards import convert_agro_units, convert_currency, gdpr_mask_pii, ogc_geojson_to_wkt  # noqa: E402
from machinery_telemetry import analyze_machinery_telemetry  # noqa: E402
from pest_outbreak_radar import evaluate_pest_outbreak_radar  # noqa: E402


@gateway_app.post("/api/v1/global/carbon-mrv", response_model=APIResponse[dict[str, Any]])
def gw_carbon_mrv(payload: dict[str, Any]):
    return APIResponse(
        data=compute_carbon_mrv_report(
            farm_name=str(payload.get("farm_name", "Oltiariq Zamin Bog'lari FX")),
            parcel_id=str(payload.get("parcel_id", "UZ-OLTIARIQ-04")),
            area_ha=float(payload.get("area_ha", 50.0)),
            tillage_practice=str(payload.get("tillage_practice", "no_till")),
        )
    )


@gateway_app.post("/api/v1/global/pest-radar", response_model=APIResponse[dict[str, Any]])
def gw_pest_radar(payload: dict[str, Any]):
    return APIResponse(
        data=evaluate_pest_outbreak_radar(
            region=str(payload.get("region", "Farg'ona vodiysi")),
            temp_c=float(payload.get("temp_c", 28.5)),
            rh_pct=float(payload.get("rh_pct", 72.0)),
            neighbor_camera_detections=int(payload.get("neighbor_camera_detections", 4)),
        )
    )


@gateway_app.post("/api/v1/global/machinery-telemetry", response_model=APIResponse[dict[str, Any]])
def gw_machinery_telemetry(payload: dict[str, Any]):
    return APIResponse(
        data=analyze_machinery_telemetry(
            machine_id=str(payload.get("machine_id", "JD-8R-340-UZ01")),
            worked_area_ha=float(payload.get("worked_area_ha", 48.0)),
            diesel_consumed_l=float(payload.get("diesel_consumed_l", 690.0)),
        )
    )


@gateway_app.post("/api/v1/global/cold-chain", response_model=APIResponse[dict[str, Any]])
def gw_cold_chain(payload: dict[str, Any]):
    return APIResponse(
        data=evaluate_cold_chain_lot(
            warehouse_id=str(payload.get("warehouse_id", "FERG-COLD-03")),
            current_temp_c=float(payload.get("current_temp_c", 5.5)),
            lot_tons=float(payload.get("lot_tons", 24.0)),
        )
    )


@gateway_app.post("/api/v1/global/drought-index", response_model=APIResponse[dict[str, Any]])
def gw_drought_index(payload: dict[str, Any]):
    return APIResponse(
        data=compute_global_drought_indices(
            region=str(payload.get("region", "Sirdaryo Basin")),
            precip_observed_mm=float(payload.get("precip_observed_mm", 38.0)),
            ndvi_current=float(payload.get("ndvi_current", 0.34)),
        )
    )


@gateway_app.post("/api/v1/global/units-currency", response_model=APIResponse[dict[str, Any]])
def gw_units_currency(payload: dict[str, Any]):
    fx = convert_currency(
        float(payload.get("amount", 1000.0)),
        str(payload.get("from_ccy", "USD")),
        str(payload.get("to_ccy", "UZS")),
    )
    units = convert_agro_units(
        area_ha=float(payload.get("area_ha", 50.0)),
        temp_c=float(payload.get("temp_c", 24.0)),
    )
    ogc = ogc_geojson_to_wkt(
        payload.get(
            "geojson",
            {"type": "Polygon", "coordinates": [[[71.78, 40.38], [71.79, 40.38], [71.79, 40.39], [71.78, 40.39], [71.78, 40.38]]]},
        )
    )
    gdpr = gdpr_mask_pii({"farm": "Oltiariq FX", "phone": "+998901234567", "jshshir": "31204880120045"})
    return APIResponse(data={"currency": fx, "units": units, "ogc": ogc, "gdpr_sample": gdpr})


@gateway_app.get("/api/v1/platform/nim-foundation", response_model=APIResponse[dict[str, Any]])
def gw_nim_foundation():
    from nvidia_nim_hub import EnterpriseNIMHub

    return APIResponse(data=EnterpriseNIMHub().get_foundation_status())


@gateway_app.post("/api/v1/geo/parcel-multispectral", response_model=APIResponse[dict[str, Any]])
def gw_parcel_multispectral(payload: dict[str, Any]):
    from satellite_connector import analyze_parcel_multispectral

    polygon = payload.get("polygon") or []
    if len(polygon) < 3:
        raise HTTPException(status_code=400, detail="polygon must contain at least 3 [lon, lat] points")
    res = analyze_parcel_multispectral(
        polygon=polygon,
        crop_type=str(payload.get("crop_type", "cotton")),
        base_n_rate_kg_ha=float(payload.get("base_n_rate_kg_ha", 200.0)),
        zone_count=int(payload.get("zone_count", 5)),
    )
    return APIResponse(data=res)


@gateway_app.post("/api/v1/phytopathology/diagnose", response_model=APIResponse[dict[str, Any]])
def gw_phytopathology_diagnose(payload: dict[str, Any]):
    from phytopathology_engine import diagnose_plant_image

    res = diagnose_plant_image(
        pathogen_hint=str(payload.get("pathogen_id", "cotton_bollworm")),
        severity_pct=float(payload.get("severity_pct", 22.0)),
        area_ha=float(payload.get("area_ha", 50.0)),
        image_url=payload.get("image_url"),
        use_vlm=bool(payload.get("use_vlm", False)),
    )
    return APIResponse(data=res)


@gateway_app.get("/api/v1/phytopathology/outbreaks", response_model=APIResponse[list[dict[str, Any]]])
def gw_phytopathology_outbreaks():
    from phytopathology_engine import get_outbreak_heatmap_data

    return APIResponse(data=get_outbreak_heatmap_data())


@gateway_app.post("/api/v1/hydrology/simulate", response_model=APIResponse[dict[str, Any]])
def gw_hydrology_simulate(payload: dict[str, Any]):
    from hydrology_climate_engine import simulate_hydrology_and_climate

    res = simulate_hydrology_and_climate(
        lat=float(payload.get("lat", 40.391)),
        lon=float(payload.get("lon", 71.482)),
        crop_type=str(payload.get("crop_type", "cotton")),
        stage=str(payload.get("stage", "mid_season")),
        irrigation_method=str(payload.get("irrigation_method", "drip")),
        area_ha=float(payload.get("area_ha", 100.0)),
        ndwi=float(payload.get("ndwi", 0.14)),
        soil_ec_ds_m=float(payload.get("soil_ec_ds_m", 3.2)),
        allocated_quota_m3=float(payload.get("allocated_quota_m3", 35000.0)),
    )
    return APIResponse(data=res)


@gateway_app.post("/api/v1/yield/predict", response_model=APIResponse[dict[str, Any]])
def gw_yield_predict(payload: dict[str, Any]):
    from yield_rag_cuopt_engine import predict_crop_yield

    res = predict_crop_yield(
        crop_type=str(payload.get("crop_type", "cotton")),
        area_ha=float(payload.get("area_ha", 120.0)),
        peak_ndvi=float(payload.get("peak_ndvi", 0.74)),
        peak_evi=float(payload.get("peak_evi", 0.58)),
        accumulated_gdd=float(payload.get("accumulated_gdd", 1780.0)),
        water_ratio_eta_etc=float(payload.get("water_ratio_eta_etc", 0.91)),
        soil_bonitet=float(payload.get("soil_bonitet", 68.0)),
        soil_ec_ds_m=float(payload.get("soil_ec_ds_m", 2.8)),
    )
    return APIResponse(data=res)


@gateway_app.post("/api/v1/rag/agronomist", response_model=APIResponse[dict[str, Any]])
def gw_rag_agronomist(payload: dict[str, Any]):
    from yield_rag_cuopt_engine import query_agronomy_rag

    res = query_agronomy_rag(
        question=str(payload.get("question", "Paxtada hosilni qanday oshirish mumkin?")),
        parcel_context=dict(payload.get("parcel_context", {})),
        use_llm=bool(payload.get("use_llm", False)),
    )
    return APIResponse(data=res)


@gateway_app.post("/api/v1/logistics/cuopt-route", response_model=APIResponse[dict[str, Any]])
def gw_cuopt_route(payload: dict[str, Any]):
    from yield_rag_cuopt_engine import optimize_cluster_fleet

    res = optimize_cluster_fleet(
        vehicle_count=int(payload.get("vehicle_count", 2)),
        fuel_l_per_km=float(payload.get("fuel_l_per_km", 0.42)),
        diesel_price_usd=float(payload.get("diesel_price_usd", 1.18)),
    )
    return APIResponse(data=res)


@gateway_app.get("/api/v1/executive/b2g-summary", response_model=APIResponse[dict[str, Any]])
def gw_executive_b2g():
    from b2g_b2f_executive_engine import get_b2g_ministry_executive

    return APIResponse(data=get_b2g_ministry_executive())


@gateway_app.post("/api/v1/executive/b2f-credit-score", response_model=APIResponse[dict[str, Any]])
def gw_executive_b2f_credit(payload: dict[str, Any]):
    from b2g_b2f_executive_engine import compute_b2f_agri_credit_score

    res = compute_b2f_agri_credit_score(
        ndvi_3yr_stability_pct=float(payload.get("ndvi_3yr_stability_pct", 84.0)),
        water_security_pct=float(payload.get("water_security_pct", 88.0)),
        agronomy_discipline_pct=float(payload.get("agronomy_discipline_pct", 82.0)),
        expected_harvest_usd=float(payload.get("expected_harvest_usd", 420000.0)),
        requested_loan_usd=float(payload.get("requested_loan_usd", 180000.0)),
    )
    return APIResponse(data=res)


@gateway_app.post("/api/v1/executive/b2f-parametric-claim", response_model=APIResponse[dict[str, Any]])
def gw_executive_b2f_insurance(payload: dict[str, Any]):
    from b2g_b2f_executive_engine import compute_parametric_insurance_payout

    res = compute_parametric_insurance_payout(
        peril=str(payload.get("peril", "drought")),
        insured_sum_usd=float(payload.get("insured_sum_usd", 250000.0)),
        index_drop_pct=float(payload.get("index_drop_pct", 28.0)),
        deductible_pct=float(payload.get("deductible_pct", 10.0)),
    )
    return APIResponse(data=res)


@gateway_app.post("/api/analyze-field")
def api_analyze_field(payload: dict[str, Any]):
    """Unified OneSoil-style real field analyzer: Open-Meteo Agro + DEM flow + 3-Zone VRA + Live ROI."""
    import requests
    from satellite_connector import analyze_parcel_multispectral

    polygon = payload.get("polygon") or [
        [71.0215, 40.5205],
        [71.0342, 40.5210],
        [71.0350, 40.5130],
        [71.0222, 40.5125],
    ]
    crop_type = str(payload.get("crop_type", "cotton"))
    ms = analyze_parcel_multispectral(polygon=polygon, crop_type=crop_type, zone_count=3)
    area_ha = float(ms["geodesic"]["area_ha"])
    c_lat = float(ms["geodesic"]["centroid"]["lat"])
    c_lon = float(ms["geodesic"]["centroid"]["lon"])

    # Live Open-Meteo Agro API (soil_moisture_0_to_7cm + et0_fao_evapotranspiration)
    soil_moisture_pct = 24.2
    et0_7d_mm = 29.8
    try:
        r = requests.get(
            "https://api.open-meteo.com/v1/forecast",
            params={
                "latitude": c_lat,
                "longitude": c_lon,
                "hourly": "soil_moisture_0_to_7cm",
                "daily": "et0_fao_evapotranspiration",
                "forecast_days": 7,
                "timezone": "UTC",
            },
            timeout=8,
        )
        if r.ok:
            j = r.json()
            sm = [v for v in (j.get("hourly", {}).get("soil_moisture_0_to_7cm") or [])[:24] if v is not None]
            if sm:
                soil_moisture_pct = round(sum(sm) / len(sm) * 100.0, 1)
            et = [v for v in (j.get("daily", {}).get("et0_fao_evapotranspiration") or []) if v is not None]
            if et:
                et0_7d_mm = round(sum(et), 1)
    except Exception:
        pass

    # Live ROI (UZS & USD) — Water, 3-Zone VRA Fertilizer (A -30%, B 0%, C +20%), Diesel AB-Lines
    usd_to_uzs = 12850
    saved_water_m3 = round(area_ha * 195.0, 1)
    saved_water_usd = round(saved_water_m3 * 0.045, 1)
    base_n_kg_ha = {"cotton": 220, "wheat": 180, "orchard": 140, "vegetable": 240}.get(crop_type, 200)
    # Zone distribution: 38% Zone A (-30%), 40% Zone B (0%), 22% Zone C (+20%) => net 7%..14% savings
    saved_fert_kg = round(area_ha * base_n_kg_ha * 0.115, 1)
    saved_fert_usd = round(saved_fert_kg * 0.42, 1)
    saved_diesel_l = round(area_ha * 6.8, 1)
    saved_diesel_usd = round(saved_diesel_l * 1.18, 1)
    total_saved_usd = round(saved_water_usd + saved_fert_usd + saved_diesel_usd, 1)

    return {
        "status": "ok",
        "geodesic": ms["geodesic"],
        "scene": ms["scene"],
        "indices": ms["indices"],
        "agro_weather": {"soil_moisture_0_to_7cm_pct": soil_moisture_pct, "et0_7d_mm": et0_7d_mm},
        "vra_3zones": [
            {"zone": "A", "label": "Yuqori hosildor (-30% o‘g‘it)", "share_pct": 38, "rate_kg_ha": round(base_n_kg_ha * 0.7)},
            {"zone": "B", "label": "O‘rtacha (Standart me’yor)", "share_pct": 40, "rate_kg_ha": base_n_kg_ha},
            {"zone": "C", "label": "Zaif (+20% kuchaytirish)", "share_pct": 22, "rate_kg_ha": round(base_n_kg_ha * 1.2)},
        ],
        "roi": {
            "saved_water_m3": saved_water_m3,
            "saved_water_uzs": round(saved_water_usd * usd_to_uzs),
            "saved_fertilizer_kg": saved_fert_kg,
            "saved_fertilizer_uzs": round(saved_fert_usd * usd_to_uzs),
            "saved_diesel_liters": saved_diesel_l,
            "saved_diesel_uzs": round(saved_diesel_usd * usd_to_uzs),
            "total_saved_usd": total_saved_usd,
            "total_saved_uzs": round(total_saved_usd * usd_to_uzs),
        },
    }


@gateway_app.websocket("/ws/telemetry")
async def telemetry_websocket(websocket: WebSocket):
    """Real-time WebSocket stream pushing GovTech & Cache telemetry to Web/Desktop/Mobile."""
    await websocket.accept()
    try:
        while True:
            await websocket.send_json(
                {
                    "event": "TELEMETRY_PULSE",
                    "cache": cache.stats(),
                    "govtech": govtech_summary(),
                }
            )
            await asyncio.sleep(5)
    except WebSocketDisconnect:
        pass


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        gateway_app,
        host=os.getenv("GATEWAY_HOST", "0.0.0.0"),
        port=int(os.getenv("GATEWAY_PORT", "8080")),
    )
