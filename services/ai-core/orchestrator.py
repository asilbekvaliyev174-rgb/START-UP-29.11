"""LangGraph 5-Agent + DeepTech Physical AI Orchestrator for TERRA-MIND AI (AGRO-OS GLOBAL).

Unifies all 5 DeepTech Core Engines inside a single LangGraph StateGraph:
  1. Zero-Hardware Virtual IoT Sensor Synthesis (services/geo-engine/virtual_sensors.py)
  2. Spatio-Temporal Causal 'What-If' FAO-56 Simulator (engines/causal_digital_twin.py)
  3. Autonomous Multi-Agent Game-Theoretic Pareto Council (engines/pareto_council.py)
  4. Agro-FinTech Bank Credit Scoring & Parametric Insurance (services/erp-finance/agro_scoring_engine.py)
  5. Deterministic Symbolic Agro-Safety Guardrails (guardrails/deterministic_guardrails.py)
  + NVIDIA Nemotron 3 Ultra Executive Synthesis via OpenRouter
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any, TypedDict

from langgraph.graph import END, START, StateGraph

# Ensure sibling service packages (geo-engine, erp-finance) are importable
SERVICES_DIR = Path(__file__).resolve().parents[1]
for sub in ("ai-core", "geo-engine", "erp-finance"):
    p = str(SERVICES_DIR / sub)
    if p not in sys.path:
        sys.path.insert(0, p)

from agro_scoring_engine import (  # noqa: E402
    compute_bank_agro_credit_score,
    evaluate_parametric_insurance,
)
from engines.causal_digital_twin import simulate_what_if_scenarios  # noqa: E402
from engines.pareto_council import run_pareto_multi_agent_council  # noqa: E402
from geo_engine import DigitalTwinStore, evaluate_geo_financial_twin  # noqa: E402
from guardrails.deterministic_guardrails import verify_agro_prescription  # noqa: E402
from model_router import NemotronModelRouter, TaskComplexity  # noqa: E402
from virtual_sensors import synthesize_virtual_iot_sensors  # noqa: E402

SKILLS_DIR = Path(__file__).resolve().parents[2] / ".antigravity" / "skills"


class AgroTwinState(TypedDict, total=False):
    # Inputs
    parcel_id: str
    region: str
    crop_type: str
    area_ha: float
    ndvi_mean: float
    ndwi_mean: float
    ndvi_3yr_history: list[float]
    market_price_usd_t: float
    baseline_yield_t_ha: float
    farmer_question: str
    image_url: str | None
    mode: str  # "farmer" | "ministry" | "bank"
    use_llm: bool
    proposed_substance: str
    proposed_dose_per_ha: float
    days_to_harvest: int

    # Optional live satellite & agro-weather telemetry
    lat: float | None
    lon: float | None
    satellite_meta: dict[str, Any]
    weather_et0: dict[str, Any]

    # DeepTech Engine Outputs
    twin_snapshot: dict[str, Any]
    virtual_iot: dict[str, Any]
    causal_simulations: list[dict[str, Any]]
    pareto_council: dict[str, Any]
    bank_credit_report: dict[str, Any]
    parametric_insurance: dict[str, Any]
    safety_certificate: dict[str, Any]

    # Agent reports
    geo_satellite_report: str
    agronomist_vision_report: str
    agro_financier_report: str
    global_export_report: str
    ministry_govtech_report: str
    executive_decision: str
    models_used: list[str]


class AgroOSOrchestrator:
    """Central LangGraph brain connecting all 5 TERRA-MIND AI agents & DeepTech engines."""

    def __init__(
        self,
        router: NemotronModelRouter | None = None,
        store: DigitalTwinStore | None = None,
    ) -> None:
        self.router = router or NemotronModelRouter()
        self.store = store or DigitalTwinStore()
        self.skills = self._load_skills()
        self.graph = self._build_graph()

    @staticmethod
    def _load_skills() -> dict[str, str]:
        loaded: dict[str, str] = {}
        if SKILLS_DIR.exists():
            for md_file in SKILLS_DIR.rglob("*.md"):
                loaded[md_file.stem] = md_file.read_text(encoding="utf-8")
        return loaded

    def _node_geo_and_virtual_iot(self, state: AgroTwinState) -> AgroTwinState:
        parcel_id = state.get("parcel_id", "UZ-FERG-050")
        region = state.get("region", "Fergana Valley")
        crop_type = state.get("crop_type", "Winter Wheat")
        area_ha = float(state.get("area_ha", 50.0))
        ndvi_mean = float(state.get("ndvi_mean", 0.39))
        ndwi_mean = float(state.get("ndwi_mean", -0.11))
        wx = state.get("weather_et0") or {}
        sat = state.get("satellite_meta") or {}

        snap = evaluate_geo_financial_twin(
            parcel_id=parcel_id,
            region=region,
            crop_type=crop_type,
            area_ha=area_ha,
            ndvi_mean=ndvi_mean,
            ndwi_mean=ndwi_mean,
            market_price_usd_t=float(state.get("market_price_usd_t", 340.0)),
            baseline_yield_t_ha=float(state.get("baseline_yield_t_ha", 5.4)),
        )
        self.store.save_snapshot(snap)

        viot = synthesize_virtual_iot_sensors(
            parcel_id=parcel_id,
            area_ha=area_ha,
            ndvi=ndvi_mean,
            ndwi=ndwi_mean,
            surface_soil_moisture_m3=wx.get("soil_moisture_0_1cm"),
            temp_max_c=wx.get("temp_max_7d_c"),
            et0_7d_mm=wx.get("et0_7d_mm"),
        )

        sat_note = (
            f" | Live Sentinel-2: {sat['scene_id']} (cloud={sat.get('cloud_cover_pct')}%)"
            if sat.get("scene_found")
            else ""
        )
        report = (
            f"Parcel {parcel_id} ({region}, {area_ha} ha {crop_type}): "
            f"NDVI={snap.ndvi_mean}, NDWI={snap.ndwi_mean}, Virtual Soil Moisture={viot.virtual_soil_moisture_pct}%, "
            f"Salinity EC={viot.virtual_soil_salinity_ec_dsm} dS/m ({viot.salinity_class}), "
            f"IoT Hardware Saved=${viot.hardware_capex_saved_usd:,.0f}.{sat_note}"
        )
        return {
            "twin_snapshot": snap.to_dict(),
            "virtual_iot": viot.to_dict(),
            "geo_satellite_report": report,
            "models_used": [],
        }

    def _node_causal_and_pareto_council(self, state: AgroTwinState) -> AgroTwinState:
        snap = state["twin_snapshot"]
        viot = state["virtual_iot"]
        wx = state.get("weather_et0") or {}

        sims = simulate_what_if_scenarios(
            area_ha=float(snap["area_ha"]),
            ndvi_current=float(snap["ndvi_mean"]),
            soil_salinity_ec_dsm=float(viot["virtual_soil_salinity_ec_dsm"]),
            t_min_c=float(wx.get("temp_min_7d_c") if wx.get("temp_min_7d_c") is not None else 4.0),
            t_max_c=float(wx.get("temp_max_7d_c") if wx.get("temp_max_7d_c") is not None else 18.0),
            precip_45d_mm=float(wx.get("precipitation_7d_mm", 25.0)) * 2.2,
            baseline_yield_t_ha=float(state.get("baseline_yield_t_ha", 5.4)),
            market_price_usd_t=float(state.get("market_price_usd_t", 340.0)),
        )
        council = run_pareto_multi_agent_council(sims, mode=state.get("mode", "farmer"))
        winner = council["selected_scenario"]

        agro_report = (
            f"Pareto-Optimal Strategy: '{winner['label']}' -> "
            f"Projected 45d Yield={winner['projected_yield_t_ha']} t/ha, "
            f"Water Saved={winner['water_saved_pct']}%, "
            f"Net Profit=${winner['net_profit_usd']:,.2f}, EU MRL Score={winner['eu_mrl_compliance_score']}."
        )
        return {
            "causal_simulations": [s.to_dict() for s in sims],
            "pareto_council": council,
            "agronomist_vision_report": agro_report,
        }

    def _node_fintech_and_insurance(self, state: AgroTwinState) -> AgroTwinState:
        snap = state["twin_snapshot"]
        viot = state["virtual_iot"]
        wx = state.get("weather_et0") or {}
        winner = state["pareto_council"]["selected_scenario"]

        ndvi_hist = state.get("ndvi_3yr_history") or [
            max(0.25, snap["ndvi_mean"] + 0.08),
            max(0.30, snap["ndvi_mean"] + 0.14),
            max(0.20, snap["ndvi_mean"]),
        ]
        credit = compute_bank_agro_credit_score(
            parcel_id=snap["parcel_id"],
            area_ha=float(snap["area_ha"]),
            ndvi_3yr_history=ndvi_hist,
            soil_salinity_ec_dsm=float(viot["virtual_soil_salinity_ec_dsm"]),
            expected_annual_revenue_usd=float(winner["gross_revenue_usd"]),
        )
        insurance = evaluate_parametric_insurance(
            parcel_id=snap["parcel_id"],
            area_ha=float(snap["area_ha"]),
            policy_sum_insured_usd=float(winner["gross_revenue_usd"]) * 0.70,
            temp_min_7d_c=wx.get("temp_min_7d_c"),
            temp_max_7d_c=wx.get("temp_max_7d_c"),
            water_deficit_7d_mm=float(wx.get("water_deficit_7d_mm", 0.0)),
            ndvi_current=float(snap["ndvi_mean"]),
            ndvi_3yr_baseline=float(sum(ndvi_hist) / len(ndvi_hist)),
        )
        fin_report = (
            f"Bank Credit Score={credit.agro_credit_score}/950 (Tier {credit.risk_tier}), "
            f"Credit Limit=${credit.recommended_credit_limit_usd:,.2f} @ {credit.suggested_apr_pct}% APR. "
            f"Parametric Insurance Triggered={insurance.triggered} (Auto-Payout=${insurance.auto_payout_usd:,.2f})."
        )
        return {
            "bank_credit_report": credit.to_dict(),
            "parametric_insurance": insurance.to_dict(),
            "agro_financier_report": fin_report,
        }

    def _node_guardrails_and_export(self, state: AgroTwinState) -> AgroTwinState:
        substance = state.get("proposed_substance", "potassium_nitrate")
        dose = float(state.get("proposed_dose_per_ha", 10.0))
        days_to_harvest = int(state.get("days_to_harvest", 45))

        cert = verify_agro_prescription(
            substance=substance,
            dose_per_ha=dose,
            days_to_harvest=days_to_harvest,
            export_target_eu=True,
        )
        export_report = (
            f"Symbolic Safety Gate ({cert.status}): Substance={cert.substance}, "
            f"Verified Dose={cert.verified_dose_per_ha}/ha, EU Export Safe={cert.eu_export_safe}."
        )
        summary = self.store.get_govtech_summary()
        gov_report = (
            f"GovTech Regional Telemetry: {summary['total_analyses']} parcels analyzed "
            f"({summary['total_area_ha']} ha), cumulative net value protected=${summary['total_net_gain_usd']:,.2f}."
        )
        return {
            "safety_certificate": cert.to_dict(),
            "global_export_report": export_report,
            "ministry_govtech_report": gov_report,
        }

    def _node_executive_synthesis(self, state: AgroTwinState) -> AgroTwinState:
        if not state.get("use_llm", True):
            return {
                "executive_decision": (
                    f"{state['geo_satellite_report']} | "
                    f"{state['agronomist_vision_report']} | "
                    f"{state['agro_financier_report']} | "
                    f"{state['global_export_report']}"
                )
            }

        debate_lines = "\n".join(state["pareto_council"]["debate_log"])
        synthesis_prompt = (
            f"Mode: {state.get('mode', 'farmer')}\n"
            f"Question: {state.get('farmer_question', 'Provide the Pareto-optimal geo-financial decision.')}\n\n"
            f"1. Virtual IoT & Satellite: {state['geo_satellite_report']}\n"
            f"2. Pareto Council Debate:\n{debate_lines}\n"
            f"3. Bank Credit & Parametric Insurance: {state['agro_financier_report']}\n"
            f"4. Deterministic Safety Gate: {state['global_export_report']}\n"
            f"5. Ministry GovTech: {state['ministry_govtech_report']}\n\n"
            "Write a sharp 4-bullet executive decision grounded strictly in these exact numbers (USD profit, water saved %, credit tier, and safety verification)."
        )
        res = self.router.invoke(
            prompt=synthesis_prompt,
            system_prompt=(
                "You are the Executive Principal AI Architect of TERRA-MIND AI (AGRO-OS GLOBAL). "
                "Output concise, bankable, mathematically grounded bullets."
            ),
            prefer=TaskComplexity.REASONING,
            max_tokens=1200,
        )
        models = list(state.get("models_used", [])) + [res["model_used"]]
        return {
            "executive_decision": res["content"],
            "models_used": models,
        }

    def _build_graph(self):
        builder = StateGraph(AgroTwinState)
        builder.add_node("geo_and_virtual_iot", self._node_geo_and_virtual_iot)
        builder.add_node("causal_and_pareto_council", self._node_causal_and_pareto_council)
        builder.add_node("fintech_and_insurance", self._node_fintech_and_insurance)
        builder.add_node("guardrails_and_export", self._node_guardrails_and_export)
        builder.add_node("executive_synthesis", self._node_executive_synthesis)

        builder.add_edge(START, "geo_and_virtual_iot")
        builder.add_edge("geo_and_virtual_iot", "causal_and_pareto_council")
        builder.add_edge("causal_and_pareto_council", "fintech_and_insurance")
        builder.add_edge("fintech_and_insurance", "guardrails_and_export")
        builder.add_edge("guardrails_and_export", "executive_synthesis")
        builder.add_edge("executive_synthesis", END)
        return builder.compile()

    def run(self, payload: AgroTwinState) -> AgroTwinState:
        return self.graph.invoke(payload)
