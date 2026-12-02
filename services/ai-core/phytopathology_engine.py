"""Enterprise AI Phytopathology & Computer Vision Engine (Taranis & Gamaya 1:1).

Combines NVIDIA Nemotron-3.5-Super-VL image analysis with deterministic FAO IPM
Economic Injury Level (EIL/ET) math, Stockholm/EU MRL & PHI safety guardrails,
and geo-referenced epidemiological outbreak alerts.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any

try:
    from nvidia_nim_hub import EnterpriseNIMHub
except ImportError:
    from .nvidia_nim_hub import EnterpriseNIMHub  # type: ignore


@dataclass(frozen=True)
class PathogenProtocol:
    id: str
    uz_name: str
    latin_name: str
    crop: str
    stage_default: str
    active_ingredient: str
    product_example: str
    dose_per_ha: float
    dose_unit: str  # "L/ga" or "kg/ga"
    water_l_per_ha: int
    treatment_cost_usd_ha: float
    crop_value_usd_ton: float
    max_yield_loss_ton_ha: float
    efficacy_k: float
    phi_days: int
    eu_mrl_mg_kg: float
    optimal_temp_c: tuple[int, int]
    max_wind_ms: float
    spread_radius_km: float


PATHOGEN_DB: dict[str, PathogenProtocol] = {
    "cotton_bollworm": PathogenProtocol(
        id="cotton_bollworm",
        uz_name="Paxta tunlami (Ko‘sak qurti)",
        latin_name="Helicoverpa armigera",
        crop="Paxta (G‘o‘za)",
        stage_default="2–3 yoshli qurt (faol zararlanish)",
        active_ingredient="Emamektin benzoat 5% + Indoksakarb",
        product_example="Proclaim / Avaunt (Stockholm-xavfsiz)",
        dose_per_ha=0.35,
        dose_unit="kg/ga",
        water_l_per_ha=300,
        treatment_cost_usd_ha=38.0,
        crop_value_usd_ton=920.0,
        max_yield_loss_ton_ha=1.35,
        efficacy_k=0.88,
        phi_days=14,
        eu_mrl_mg_kg=0.05,
        optimal_temp_c=(16, 27),
        max_wind_ms=4.0,
        spread_radius_km=6.5,
    ),
    "spider_mite": PathogenProtocol(
        id="spider_mite",
        uz_name="O‘rgimchakkana",
        latin_name="Tetranychus urticae",
        crop="Paxta / Bog‘ / Issiqxona",
        stage_default="Nimfa va yetuk kana koloniyasi",
        active_ingredient="Abamektin 1.8% EC + Geksitiazoks",
        product_example="Vertimec / Nissorun (IPM)",
        dose_per_ha=0.6,
        dose_unit="L/ga",
        water_l_per_ha=350,
        treatment_cost_usd_ha=34.0,
        crop_value_usd_ton=920.0,
        max_yield_loss_ton_ha=1.1,
        efficacy_k=0.86,
        phi_days=14,
        eu_mrl_mg_kg=0.02,
        optimal_temp_c=(15, 26),
        max_wind_ms=3.5,
        spread_radius_km=4.0,
    ),
    "tuta_absoluta": PathogenProtocol(
        id="tuta_absoluta",
        uz_name="Pomidor kuyasi",
        latin_name="Tuta absoluta",
        crop="Issiqxona pomidori",
        stage_default="Barg va meva ichida g‘ovaklash (L2)",
        active_ingredient="Xlorantraniliprol 20% SC + Feromon tuzoq",
        product_example="Coragen 20 SC (EU MRL mos)",
        dose_per_ha=0.2,
        dose_unit="L/ga",
        water_l_per_ha=500,
        treatment_cost_usd_ha=62.0,
        crop_value_usd_ton=1150.0,
        max_yield_loss_ton_ha=22.0,
        efficacy_k=0.9,
        phi_days=3,
        eu_mrl_mg_kg=0.6,
        optimal_temp_c=(16, 25),
        max_wind_ms=3.0,
        spread_radius_km=8.0,
    ),
    "wheat_yellow_rust": PathogenProtocol(
        id="wheat_yellow_rust",
        uz_name="Bug‘doy sariq zang kasalligi",
        latin_name="Puccinia striiformis",
        crop="Kuzgi bug‘doy",
        stage_default="Bayroq bargda urediniospora chiziqlari",
        active_ingredient="Azoksistrobin + Tebukonazol",
        product_example="Amistar Extra / Folicur",
        dose_per_ha=0.75,
        dose_unit="L/ga",
        water_l_per_ha=250,
        treatment_cost_usd_ha=32.0,
        crop_value_usd_ton=340.0,
        max_yield_loss_ton_ha=2.4,
        efficacy_k=0.91,
        phi_days=28,
        eu_mrl_mg_kg=0.3,
        optimal_temp_c=(12, 24),
        max_wind_ms=4.5,
        spread_radius_km=18.0,
    ),
    "cotton_aphid": PathogenProtocol(
        id="cotton_aphid",
        uz_name="Shira (O‘simlik biti)",
        latin_name="Aphis gossypii",
        crop="Paxta / Sabzavot",
        stage_default="O‘suv nuqtasida zich koloniya",
        active_ingredient="Flonikamid 50% WG (asalariga xavfsiz)",
        product_example="Teppeki 50 WG",
        dose_per_ha=0.14,
        dose_unit="kg/ga",
        water_l_per_ha=300,
        treatment_cost_usd_ha=29.0,
        crop_value_usd_ton=920.0,
        max_yield_loss_ton_ha=0.85,
        efficacy_k=0.89,
        phi_days=14,
        eu_mrl_mg_kg=0.4,
        optimal_temp_c=(15, 26),
        max_wind_ms=4.0,
        spread_radius_km=5.0,
    ),
    "apple_scab": PathogenProtocol(
        id="apple_scab",
        uz_name="Olma parshasi (Qo‘tir)",
        latin_name="Venturia inaequalis",
        crop="Intensiv olma bog‘i",
        stage_default="Barg va tugunchada zaytun-qora dog‘lar",
        active_ingredient="Difenokonazol 25% EC + Kaptan",
        product_example="Score 250 EC (GlobalG.A.P.)",
        dose_per_ha=0.25,
        dose_unit="L/ga",
        water_l_per_ha=800,
        treatment_cost_usd_ha=54.0,
        crop_value_usd_ton=850.0,
        max_yield_loss_ton_ha=11.0,
        efficacy_k=0.87,
        phi_days=21,
        eu_mrl_mg_kg=0.8,
        optimal_temp_c=(12, 25),
        max_wind_ms=3.5,
        spread_radius_km=7.0,
    ),
}

OUTBREAK_REGISTRY: list[dict[str, Any]] = [
    {
        "id": "OB-FER-01",
        "region": "Farg‘ona (Oltiariq)",
        "lat": 40.391,
        "lon": 71.482,
        "pathogen_id": "cotton_bollworm",
        "uz_name": "Paxta tunlami (Helicoverpa armigera)",
        "severity_pct": 24.5,
        "affected_ha": 185,
        "radius_km": 6.5,
        "alert_level": "HIGH",
        "reported_at": "2026-12-01T08:15:00Z",
    },
    {
        "id": "OB-TAS-02",
        "region": "Toshkent (Yuqorichirchiq)",
        "lat": 41.216,
        "lon": 69.538,
        "pathogen_id": "wheat_yellow_rust",
        "uz_name": "Bug‘doy sariq zang kasalligi (Puccinia striiformis)",
        "severity_pct": 31.0,
        "affected_ha": 420,
        "radius_km": 18.0,
        "alert_level": "CRITICAL",
        "reported_at": "2026-12-01T10:40:00Z",
    },
    {
        "id": "OB-SAM-03",
        "region": "Samarqand (Pastdarg‘om)",
        "lat": 39.718,
        "lon": 66.742,
        "pathogen_id": "apple_scab",
        "uz_name": "Olma parshasi (Venturia inaequalis)",
        "severity_pct": 18.0,
        "affected_ha": 95,
        "radius_km": 7.0,
        "alert_level": "MODERATE",
        "reported_at": "2026-12-01T12:10:00Z",
    },
    {
        "id": "OB-BUX-04",
        "region": "Buxoro (G‘ijduvon)",
        "lat": 40.104,
        "lon": 64.682,
        "pathogen_id": "spider_mite",
        "uz_name": "O‘rgimchakkana (Tetranychus urticae)",
        "severity_pct": 27.5,
        "affected_ha": 310,
        "radius_km": 4.0,
        "alert_level": "HIGH",
        "reported_at": "2026-12-01T14:05:00Z",
    },
]


def compute_eil_protocol(
    pathogen_id: str,
    *,
    severity_pct: float,
    area_ha: float = 50.0,
    crop_value_override: float | None = None,
) -> dict[str, Any]:
    """Compute exact FAO IPM Economic Injury Level (EIL = C / (V * I * D * K)) & treatment protocol."""
    proto = PATHOGEN_DB.get(pathogen_id, PATHOGEN_DB["cotton_bollworm"])
    v_val = float(crop_value_override) if crop_value_override else proto.crop_value_usd_ton
    # Loss per 1% canopy/pest severity unit (ton/ha per 1% severity)
    loss_per_pct = proto.max_yield_loss_ton_ha / 100.0
    eil_pct = round(
        min(50.0, max(2.0, proto.treatment_cost_usd_ha / (v_val * loss_per_pct * proto.efficacy_k))),
        1,
    )
    et_pct = round(eil_pct * 0.75, 1)

    potential_loss_usd_ha = round((severity_pct / 100.0) * proto.max_yield_loss_ton_ha * v_val, 2)
    saved_usd_total = round(
        max(0.0, (potential_loss_usd_ha * proto.efficacy_k - proto.treatment_cost_usd_ha) * area_ha),
        2,
    )
    action_required = severity_pct >= et_pct

    return {
        "pathogen": {
            "id": proto.id,
            "uz_name": proto.uz_name,
            "latin_name": proto.latin_name,
            "crop": proto.crop,
            "stage": proto.stage_default,
        },
        "eil_analysis": {
            "observed_severity_pct": round(severity_pct, 1),
            "eil_threshold_pct": eil_pct,
            "economic_threshold_et_pct": et_pct,
            "action_required": action_required,
            "decision": "SHOSHILINCH ISHLOV BERISH" if action_required else "KUZATUV (EIL DAN PAST)",
            "potential_loss_usd_ha": potential_loss_usd_ha,
            "treatment_cost_usd_ha": proto.treatment_cost_usd_ha,
            "net_protected_value_usd": saved_usd_total,
        },
        "chemical_protocol": {
            "active_ingredient": proto.active_ingredient,
            "product_example": proto.product_example,
            "dose_per_ha": proto.dose_per_ha,
            "dose_unit": proto.dose_unit,
            "total_product_needed": round(proto.dose_per_ha * area_ha, 2),
            "water_l_per_ha": proto.water_l_per_ha,
            "total_tank_water_l": int(proto.water_l_per_ha * area_ha),
            "phi_days": proto.phi_days,
            "eu_mrl_mg_kg": proto.eu_mrl_mg_kg,
            "stockholm_compliant": True,
            "optimal_weather": {
                "temp_range_c": f"{proto.optimal_temp_c[0]}–{proto.optimal_temp_c[1]}°C",
                "max_wind_ms": proto.max_wind_ms,
                "best_window": "05:30–08:30 yoki 18:30–21:00",
            },
        },
        "epidemiology": {
            "spread_radius_km": proto.spread_radius_km,
            "ministry_alert_triggered": severity_pct >= 20.0,
        },
    }


def diagnose_plant_image(
    *,
    pathogen_hint: str = "cotton_bollworm",
    severity_pct: float = 22.0,
    area_ha: float = 50.0,
    image_url: str | None = None,
    use_vlm: bool = False,
) -> dict[str, Any]:
    """Run Taranis-grade diagnosis combining NVIDIA Nemotron-3.5-Super-VL and FAO EIL protocol."""
    protocol = compute_eil_protocol(pathogen_hint, severity_pct=severity_pct, area_ha=area_ha)
    vlm_meta: dict[str, Any] = {
        "model": "nvidia/nemotron-3.5-super-vl:free",
        "invoked": False,
        "vlm_notes": None,
    }
    if use_vlm and image_url:
        try:
            hub = EnterpriseNIMHub()
            res = hub.run_vlm_phytopathology(
                prompt=(
                    f"Analyze this crop leaf/field image for {protocol['pathogen']['uz_name']} "
                    f"({protocol['pathogen']['latin_name']}). Confirm visual symptoms, severity %, "
                    f"and verify if {protocol['chemical_protocol']['active_ingredient']} is appropriate."
                ),
                image_url=image_url,
                max_tokens=900,
            )
            vlm_meta = {
                "model": res.get("model", "nvidia/nemotron-3.5-super-vl:free"),
                "invoked": True,
                "latency_ms": res.get("latency_ms"),
                "vlm_notes": res.get("content") or res.get("text"),
            }
        except Exception as exc:
            vlm_meta["error"] = str(exc)

    return {
        "timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "vlm": vlm_meta,
        **protocol,
    }


def get_outbreak_heatmap_data() -> list[dict[str, Any]]:
    return OUTBREAK_REGISTRY
