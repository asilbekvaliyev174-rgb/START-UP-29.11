"""Agent_Ministry_Analyst: District, Region & Republic Crop Balance & Water Risk Agent."""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

SERVICES_DIR = Path(__file__).resolve().parents[2]
for sub in ("ai-core", "uzbekistan-govtech"):
    p = str(SERVICES_DIR / sub)
    if p not in sys.path:
        sys.path.insert(0, p)

from geo_engine import DigitalTwinStore
from uzbek_voice_assistant import UzbekistanGovTechLedger
from water_quota_engine import FarmWaterRequest, compute_siu_water_schedule


class Agent_Ministry_Analyst:
    """Generates district, regional, and national crop balance, water scarcity risk & yield forecasts."""

    name = "Agent_Ministry_Analyst"
    role = "Ministry of Agriculture & Water Resources Macro-GovTech Strategist"

    def __init__(
        self,
        twin_store: DigitalTwinStore | None = None,
        uz_ledger: UzbekistanGovTechLedger | None = None,
    ) -> None:
        self.twin_store = twin_store or DigitalTwinStore()
        self.uz_ledger = uz_ledger or UzbekistanGovTechLedger()

    def generate_regional_brief(
        self,
        *,
        district: str = "Oltiariq tumani",
        region: str = "Farg'ona viloyati",
        canal_available_m3: float = 120_000.0,
    ) -> dict[str, Any]:
        global_summary = self.twin_store.get_govtech_summary()
        district_stats = self.uz_ledger.get_district_dashboard(district)
        water_plan = compute_siu_water_schedule(
            district=district,
            siu_name=f"{district} SIU Markazi",
            canal_available_m3=canal_available_m3,
            farms=[
                FarmWaterRequest("F1", f"{district} Bog'lari FX", 50.0, "Uzumzor", -0.15),
                FarmWaterRequest("F2", f"{district} G'alla Klasteri", 80.0, "G'alla", -0.08),
            ],
        )
        return {
            "agent": self.name,
            "scope": f"{district} / {region} / O'zbekiston Respublikasi",
            "district_1c_formalization": district_stats,
            "national_digital_twin_rollup": global_summary,
            "water_scarcity_balance": {
                "siu_name": water_plan["siu_name"],
                "distributable_m3": water_plan["distributable_m3"],
                "estimated_water_savings_pct": water_plan["estimated_water_savings_pct"],
                "fairness_index": water_plan["conflict_free_fairness_index"],
            },
            "food_security_status": "STABLE_MONITORED",
        }
