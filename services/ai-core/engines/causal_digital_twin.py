"""Engine 1: Spatio-Temporal Causal AI & FAO-56 Penman-Monteith 'What-If' Simulator.

Combines FAO-56 Penman-Monteith evapotranspiration physics, Mitscherlich-Baule
nutrient-yield response, and 45-day counterfactual intervention modeling so
farmers and ministries can simulate exact yield, water, and USD profit outcomes
BEFORE taking action.
"""

from __future__ import annotations

import math
from dataclasses import asdict, dataclass
from typing import Any


@dataclass
class WhatIfScenarioInput:
    scenario_id: str
    label: str
    irrigation_delta_pct: float  # e.g., -15.0 means 15% less water
    nitrogen_kg_ha: float  # synthetic N kg/ha
    organic_compost_t_ha: float  # organic fertilizer t/ha
    chemical_spray_risk: float  # 0.0 (organic/IPM) to 1.0 (heavy synthetic)


@dataclass
class CausalSimulationResult:
    scenario_id: str
    label: str
    et0_mm_day: float
    etc_45d_mm: float
    water_applied_m3_ha: float
    water_saved_pct: float
    projected_yield_t_ha: float
    yield_delta_pct: float
    total_cost_usd: float
    gross_revenue_usd: float
    net_profit_usd: float
    eu_mrl_compliance_score: float  # 0.0 - 1.0
    salinity_impact_delta: float  # negative is improvement

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def fao56_penman_monteith_et0(
    *,
    t_min_c: float,
    t_max_c: float,
    rh_mean_pct: float = 55.0,
    wind_u2_ms: float = 2.1,
    solar_rad_mj_m2_day: float = 16.5,
    elevation_m: float = 580.0,
) -> float:
    """Compute daily reference evapotranspiration ET0 (mm/day) via FAO-56 Penman-Monteith."""
    t_mean = (t_min_c + t_max_c) / 2.0
    # Atmospheric pressure (kPa) & psychrometric constant gamma (kPa/°C)
    p_kpa = 101.3 * (((293.0 - 0.0065 * elevation_m) / 293.0) ** 5.26)
    gamma = 0.000665 * p_kpa

    # Saturation vapor pressure (kPa)
    e_tmin = 0.6108 * math.exp((17.27 * t_min_c) / (t_min_c + 237.3))
    e_tmax = 0.6108 * math.exp((17.27 * t_max_c) / (t_max_c + 237.3))
    e_s = (e_tmin + e_tmax) / 2.0
    e_a = e_s * (max(10.0, min(100.0, rh_mean_pct)) / 100.0)

    # Slope of saturation vapor pressure curve Delta (kPa/°C)
    delta = (4098.0 * (0.6108 * math.exp((17.27 * t_mean) / (t_mean + 237.3)))) / (
        (t_mean + 237.3) ** 2
    )

    # Net radiation approximation Rn (MJ/m2/day) for albedo=0.23
    r_n = max(1.0, 0.77 * solar_rad_mj_m2_day - 2.1)
    g_flux = 0.0  # Daily soil heat flux ~ 0

    num = 0.408 * delta * (r_n - g_flux) + gamma * (900.0 / (t_mean + 273.0)) * wind_u2_ms * (
        e_s - e_a
    )
    den = delta + gamma * (1.0 + 0.34 * wind_u2_ms)
    et0 = max(0.3, num / den)
    return round(et0, 3)


def simulate_what_if_scenarios(
    *,
    area_ha: float,
    ndvi_current: float,
    soil_salinity_ec_dsm: float,
    t_min_c: float,
    t_max_c: float,
    precip_45d_mm: float = 42.0,
    baseline_yield_t_ha: float = 5.4,
    market_price_usd_t: float = 340.0,
    crop_kc: float = 1.05,
    horizon_days: int = 45,
    scenarios: list[WhatIfScenarioInput] | None = None,
) -> list[CausalSimulationResult]:
    """Run 45-day Spatio-Temporal Causal 'What-If' simulations for a parcel."""
    et0_day = fao56_penman_monteith_et0(t_min_c=t_min_c, t_max_c=t_max_c)
    etc_horizon_mm = round(et0_day * crop_kc * horizon_days, 2)
    baseline_irrig_mm = max(20.0, etc_horizon_mm - precip_45d_mm)
    baseline_water_m3_ha = baseline_irrig_mm * 10.0

    if scenarios is None:
        scenarios = [
            WhatIfScenarioInput(
                scenario_id="business_as_usual",
                label="An'anaviy sug'orish + Yuqori mineral azot (Baseline)",
                irrigation_delta_pct=0.0,
                nitrogen_kg_ha=140.0,
                organic_compost_t_ha=0.0,
                chemical_spray_risk=0.65,
            ),
            WhatIfScenarioInput(
                scenario_id="deficit_15_organic_hybrid",
                label="15% suv tejash + Organik-mineral gibrid o'g'it (What-If)",
                irrigation_delta_pct=-15.0,
                nitrogen_kg_ha=70.0,
                organic_compost_t_ha=4.5,
                chemical_spray_risk=0.15,
            ),
            WhatIfScenarioInput(
                scenario_id="precision_drip_eu_export",
                label="Tomchilatib aniq sug'orish (-22% suv) + EU MRL-toza IPM",
                irrigation_delta_pct=-22.0,
                nitrogen_kg_ha=85.0,
                organic_compost_t_ha=3.0,
                chemical_spray_risk=0.08,
            ),
            WhatIfScenarioInput(
                scenario_id="max_yield_intensive",
                label="Maksimal hosil intensiv rejimi (+10% suv, yuqori o'g'it)",
                irrigation_delta_pct=10.0,
                nitrogen_kg_ha=180.0,
                organic_compost_t_ha=1.0,
                chemical_spray_risk=0.80,
            ),
        ]

    results: list[CausalSimulationResult] = []
    # Base yield capacity adjusted by current NDVI canopy state & salinity
    ndvi_factor = max(0.55, min(1.12, 0.72 + 0.55 * ndvi_current))
    salinity_penalty = max(0.0, (soil_salinity_ec_dsm - 2.0) * 0.045)

    for sc in scenarios:
        # Water availability & drip/deficit efficiency
        water_applied_m3_ha = round(
            max(0.0, baseline_water_m3_ha * (1.0 + sc.irrigation_delta_pct / 100.0)), 1
        )
        water_saved_pct = round(-sc.irrigation_delta_pct, 1)

        # Effective water stress factor Ks (moderate deficit irrigation improves WUE)
        if sc.irrigation_delta_pct >= -15.0:
            ks = 1.0 - max(0.0, -sc.irrigation_delta_pct) * 0.002
        elif sc.irrigation_delta_pct >= -25.0:
            # Precision drip compensates evaporation losses
            ks = 0.975
        else:
            ks = max(0.65, 1.0 + sc.irrigation_delta_pct * 0.01)

        # Mitscherlich-Baule nutrient response (synthetic N + bio-available organic N)
        effective_n = sc.nitrogen_kg_ha + sc.organic_compost_t_ha * 14.0
        nutrient_factor = 0.68 + 0.36 * (1.0 - math.exp(-0.018 * effective_n))

        # Organic matter buffers soil salinity
        salinity_delta = round(-0.08 * sc.organic_compost_t_ha + max(0.0, sc.irrigation_delta_pct) * 0.005, 3)
        eff_salinity_penalty = max(0.0, salinity_penalty + salinity_delta * 0.04)

        projected_yield = round(
            baseline_yield_t_ha * ndvi_factor * ks * nutrient_factor * (1.0 - eff_salinity_penalty),
            2,
        )
        yield_delta_pct = round(((projected_yield - baseline_yield_t_ha) / baseline_yield_t_ha) * 100.0, 2)

        # EU MRL compliance & export price premium (+14% for clean export-grade lots)
        eu_mrl_score = round(max(0.1, min(1.0, 1.0 - 0.75 * sc.chemical_spray_risk)), 3)
        export_premium = 1.14 if eu_mrl_score >= 0.85 else 1.0

        # Unit economics (USD for full parcel)
        water_cost_usd = area_ha * (water_applied_m3_ha * 0.025)
        n_cost_usd = area_ha * (sc.nitrogen_kg_ha * 0.85)
        organic_cost_usd = area_ha * (sc.organic_compost_t_ha * 16.0)
        ops_fixed_usd = area_ha * 120.0
        total_cost_usd = round(water_cost_usd + n_cost_usd + organic_cost_usd + ops_fixed_usd, 2)

        gross_revenue_usd = round(
            area_ha * projected_yield * market_price_usd_t * export_premium, 2
        )
        net_profit_usd = round(gross_revenue_usd - total_cost_usd, 2)

        results.append(
            CausalSimulationResult(
                scenario_id=sc.scenario_id,
                label=sc.label,
                et0_mm_day=et0_day,
                etc_45d_mm=etc_horizon_mm,
                water_applied_m3_ha=water_applied_m3_ha,
                water_saved_pct=water_saved_pct,
                projected_yield_t_ha=projected_yield,
                yield_delta_pct=yield_delta_pct,
                total_cost_usd=total_cost_usd,
                gross_revenue_usd=gross_revenue_usd,
                net_profit_usd=net_profit_usd,
                eu_mrl_compliance_score=eu_mrl_score,
                salinity_impact_delta=salinity_delta,
            )
        )

    return results
