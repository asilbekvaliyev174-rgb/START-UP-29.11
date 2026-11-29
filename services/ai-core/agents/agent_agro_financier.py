"""Agent_Agro_Financier: Unit Economics, Bank Agro-Scoring & Subsidy Autopilot Agent."""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

SERVICES_DIR = Path(__file__).resolve().parents[2]
for sub in ("ai-core", "erp-finance", "uzbekistan-govtech", "agro-verticals"):
    p = str(SERVICES_DIR / sub)
    if p not in sys.path:
        sys.path.insert(0, p)

from agro_scoring_engine import compute_bank_agro_credit_score
from engines.causal_digital_twin import simulate_what_if_scenarios
from livestock_engine import optimize_livestock_ration
from subsidy_autopilot import evaluate_uzbekistan_subsidies


class Agent_Agro_Financier:
    """Computes per-ha & per-head Unit Economics, Agro-Credit Score, and Subsidy packages."""

    name = "Agent_Agro_Financier"
    role = "Agro-FinTech CFO, 1C Unit Economics & Subsidy Specialist"

    def evaluate_farm_finance(
        self,
        *,
        farm_name: str,
        inn: str,
        district: str,
        parcel_id: str,
        area_ha: float,
        crop_type: str,
        ndvi_live: float,
        ndwi_live: float,
        salinity_ec_dsm: float,
        herd_size: int = 0,
    ) -> dict[str, Any]:
        sims = simulate_what_if_scenarios(
            area_ha=area_ha,
            ndvi_current=ndvi_live,
            soil_salinity_ec_dsm=salinity_ec_dsm,
            t_min_c=3.0,
            t_max_c=16.0,
        )
        best_sim = max(sims, key=lambda s: s.net_profit_usd)
        cost_per_ha = round(best_sim.total_cost_usd / max(area_ha, 0.1), 2)
        profit_per_ha = round(best_sim.net_profit_usd / max(area_ha, 0.1), 2)
        roi_pct = round((best_sim.net_profit_usd / max(best_sim.total_cost_usd, 1.0)) * 100.0, 1)

        credit = compute_bank_agro_credit_score(
            parcel_id=parcel_id,
            area_ha=area_ha,
            ndvi_3yr_history=[max(0.25, ndvi_live + 0.1), max(0.30, ndvi_live + 0.15), ndvi_live],
            soil_salinity_ec_dsm=salinity_ec_dsm,
            expected_annual_revenue_usd=best_sim.gross_revenue_usd,
        )
        subsidy = evaluate_uzbekistan_subsidies(
            farm_name=farm_name,
            inn=inn,
            district=district,
            parcel_id=parcel_id,
            area_ha=area_ha,
            crop_type=crop_type,
            ndvi_live=ndvi_live,
            ndwi_live=ndwi_live,
            salinity_ec_dsm=salinity_ec_dsm,
        )
        livestock_fin = (
            optimize_livestock_ration(farm_name=farm_name, herd_size=herd_size)["unit_economics_usd"]
            if herd_size > 0
            else None
        )

        return {
            "agent": self.name,
            "unit_economics_per_ha_usd": {
                "scenario": best_sim.scenario_id,
                "cost_per_ha": cost_per_ha,
                "net_profit_per_ha": profit_per_ha,
                "roi_pct": roi_pct,
                "total_parcel_net_profit_usd": best_sim.net_profit_usd,
            },
            "livestock_unit_economics_usd": livestock_fin,
            "agro_credit_score": credit.to_dict(),
            "subsidy_autopilot": {
                "total_subsidy_uzs": subsidy["total_subsidy_uzs"],
                "total_subsidy_usd": subsidy["total_subsidy_usd"],
                "preferential_credit_14pct_uzs": subsidy["preferential_credit_14pct_uzs"],
                "audit_token": subsidy["satellite_proof_of_work"]["audit_token"],
            },
        }
