"""LangGraph 5-Agent Orchestrator for TERRA-MIND AI (AGRO-OS GLOBAL).

Coordinates the 5 specialized agents over a shared Geo-Financial Digital Twin state:
  1. Geo-Satellite Agent
  2. Agronomist Vision Agent
  3. Agro-Financier 1C Agent
  4. Global Export Agent
  5. Ministry GovTech Agent
"""

from __future__ import annotations

from pathlib import Path
from typing import Any, TypedDict

from langgraph.graph import END, START, StateGraph

from geo_engine import DigitalTwinStore, evaluate_geo_financial_twin
from model_router import NemotronModelRouter, TaskComplexity

SKILLS_DIR = Path(__file__).resolve().parents[2] / ".antigravity" / "skills"


class AgroTwinState(TypedDict, total=False):
    # Inputs
    parcel_id: str
    region: str
    crop_type: str
    area_ha: float
    ndvi_mean: float
    ndwi_mean: float
    market_price_usd_t: float
    baseline_yield_t_ha: float
    farmer_question: str
    image_url: str | None
    mode: str  # "farmer" | "ministry"
    use_llm: bool

    # Optional live satellite & agro-weather telemetry
    lat: float | None
    lon: float | None
    satellite_meta: dict[str, Any]
    weather_et0: dict[str, Any]

    # Computed Geo-Financial Digital Twin
    twin_snapshot: dict[str, Any]

    # Agent outputs
    geo_satellite_report: str
    agronomist_vision_report: str
    agro_financier_report: str
    global_export_report: str
    ministry_govtech_report: str
    executive_decision: str
    models_used: list[str]


class AgroOSOrchestrator:
    """Central LangGraph brain connecting all 5 TERRA-MIND AI agents."""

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

    def _node_geo_satellite(self, state: AgroTwinState) -> AgroTwinState:
        snap = evaluate_geo_financial_twin(
            parcel_id=state.get("parcel_id", "UZ-FERG-001"),
            region=state.get("region", "Fergana"),
            crop_type=state.get("crop_type", "Winter Wheat"),
            area_ha=float(state.get("area_ha", 45.0)),
            ndvi_mean=float(state.get("ndvi_mean", 0.42)),
            ndwi_mean=float(state.get("ndwi_mean", -0.08)),
            market_price_usd_t=float(state.get("market_price_usd_t", 340.0)),
            baseline_yield_t_ha=float(state.get("baseline_yield_t_ha", 5.4)),
        )
        self.store.save_snapshot(snap)
        snap_dict = snap.to_dict()
        sat = state.get("satellite_meta") or {}
        wx = state.get("weather_et0") or {}
        sat_note = (
            f" | Live Sentinel-2 Scene: {sat['scene_id']} (cloud={sat.get('cloud_cover_pct')}%)"
            if sat.get("scene_found")
            else ""
        )
        wx_note = (
            f" | 7d ET0={wx.get('et0_7d_mm')}mm, Precip={wx.get('precipitation_7d_mm')}mm, "
            f"IrrigationNeed={wx.get('recommended_irrigation_m3_ha')}m3/ha, DroughtRisk={wx.get('drought_risk')}"
            if wx.get("drought_risk")
            else ""
        )
        report = (
            f"Parcel {snap.parcel_id} ({snap.region}, {snap.area_ha} ha {snap.crop_type}): "
            f"NDVI={snap.ndvi_mean}, NDWI={snap.ndwi_mean} -> Status={snap.stress_level}. "
            f"Yield at risk: {snap.yield_at_risk_t} t.{sat_note}{wx_note}"
        )
        return {
            "twin_snapshot": snap_dict,
            "geo_satellite_report": report,
            "models_used": [],
        }

    def _node_agronomist_vision(self, state: AgroTwinState) -> AgroTwinState:
        snap = state["twin_snapshot"]
        if state.get("image_url") and state.get("use_llm", True):
            res = self.router.invoke(
                prompt=(
                    f"Analyze crop stress for {snap['crop_type']} (NDVI={snap['ndvi_mean']}, "
                    f"NDWI={snap['ndwi_mean']}, stress={snap['stress_level']}). "
                    f"Farmer note: {state.get('farmer_question', 'Check canopy health')}."
                ),
                system_prompt=self.skills.get(
                    "agronomist_vision_agent", "You are an agronomist vision agent."
                ),
                image_url=state.get("image_url"),
                prefer=TaskComplexity.VISION,
                max_tokens=300,
            )
            models = list(state.get("models_used", [])) + [res["model_used"]]
            return {
                "agronomist_vision_report": res["content"],
                "models_used": models,
            }

        action = (
            "Immediate drip irrigation + foliar potassium-nitrogen boost (EU MRL-safe)"
            if snap["stress_level"] != "HEALTHY"
            else "Maintain current irrigation schedule; preventive bio-fungicide monitoring"
        )
        return {
            "agronomist_vision_report": f"Agronomy diagnosis ({snap['stress_level']}): {action}."
        }

    def _node_agro_financier(self, state: AgroTwinState) -> AgroTwinState:
        snap = state["twin_snapshot"]
        report = (
            f"1C Unit Economics: Intervention cost=${snap['intervention_cost_usd']:,.2f}, "
            f"Expected revenue saved=${snap['expected_revenue_saved_usd']:,.2f}, "
            f"Net Financial Gain=${snap['net_financial_gain_usd']:,.2f}. "
            f"Geo-Backed Agro-Credit Score: {snap['agro_credit_score']}/950."
        )
        return {"agro_financier_report": report}

    def _node_global_export(self, state: AgroTwinState) -> AgroTwinState:
        snap = state["twin_snapshot"]
        report = (
            f"Export Compliance ({snap['export_readiness']}): "
            f"GeoJSON parcel traceability anchored; verify Pre-Harvest Interval (PHI) "
            f"and EU Regulation 396/2005 MRL lab certificate prior to FOB shipment."
        )
        return {"global_export_report": report}

    def _node_ministry_govtech(self, state: AgroTwinState) -> AgroTwinState:
        summary = self.store.get_govtech_summary()
        snap = state["twin_snapshot"]
        report = (
            f"GovTech Regional Telemetry ({snap['region']}): "
            f"{summary['total_analyses']} monitored snapshots across {summary['total_area_ha']} ha, "
            f"avg NDVI={summary['avg_ndvi']}, cumulative net value protected=${summary['total_net_gain_usd']:,.2f}."
        )
        return {"ministry_govtech_report": report}

    def _node_executive_synthesis(self, state: AgroTwinState) -> AgroTwinState:
        if not state.get("use_llm", True):
            return {
                "executive_decision": (
                    f"{state['geo_satellite_report']} | "
                    f"{state['agro_financier_report']} | "
                    f"{state['global_export_report']}"
                )
            }

        synthesis_prompt = (
            f"Mode: {state.get('mode', 'farmer')}\n"
            f"Question: {state.get('farmer_question', 'Give optimal geo-financial action plan.')}\n"
            f"1. Geo-Satellite: {state['geo_satellite_report']}\n"
            f"2. Agronomist: {state['agronomist_vision_report']}\n"
            f"3. Financier 1C: {state['agro_financier_report']}\n"
            f"4. Global Export: {state['global_export_report']}\n"
            f"5. Ministry GovTech: {state['ministry_govtech_report']}\n\n"
            "Synthesize a concise, actionable executive decision in 4 bullet points with exact USD ROI."
        )
        res = self.router.invoke(
            prompt=synthesis_prompt,
            system_prompt=(
                "You are the Executive Orchestrator of TERRA-MIND AI (AGRO-OS GLOBAL). "
                "Be concise, numeric, and grounded strictly in the provided Digital Twin telemetry."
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
        builder.add_node("geo_satellite", self._node_geo_satellite)
        builder.add_node("agronomist_vision", self._node_agronomist_vision)
        builder.add_node("agro_financier", self._node_agro_financier)
        builder.add_node("global_export", self._node_global_export)
        builder.add_node("ministry_govtech", self._node_ministry_govtech)
        builder.add_node("executive_synthesis", self._node_executive_synthesis)

        builder.add_edge(START, "geo_satellite")
        builder.add_edge("geo_satellite", "agronomist_vision")
        builder.add_edge("agronomist_vision", "agro_financier")
        builder.add_edge("agro_financier", "global_export")
        builder.add_edge("global_export", "ministry_govtech")
        builder.add_edge("ministry_govtech", "executive_synthesis")
        builder.add_edge("executive_synthesis", END)
        return builder.compile()

    def run(self, payload: AgroTwinState) -> AgroTwinState:
        return self.graph.invoke(payload)
