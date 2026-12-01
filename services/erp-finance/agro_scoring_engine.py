"""Engine 4: Agro-FinTech Credit Scoring & Parametric Micro-Insurance Smart-Trigger.

Combines 3-year satellite NDVI/yield stability, virtual soil fertility, and 1C/Didox
accounting discipline into a real-time Bank Agro-Credit Score (300-950) plus
automated satellite/weather parametric insurance payout triggers.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any

import numpy as np


@dataclass
class AgroCreditReport:
    parcel_id: str
    agro_credit_score: int  # 300 - 950
    risk_tier: str  # AAA, AA, A, BBB, BB, C
    recommended_credit_limit_usd: float
    suggested_apr_pct: float
    collateral_waiver_eligible: bool
    score_breakdown: dict[str, int]

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass
class ParametricInsuranceTrigger:
    parcel_id: str
    policy_sum_insured_usd: float
    triggered: bool
    trigger_events: list[str]
    payout_ratio_pct: float
    auto_payout_usd: float
    inspection_commission_saved_usd: float

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def compute_bank_agro_credit_score(
    *,
    parcel_id: str,
    area_ha: float,
    ndvi_3yr_history: list[float],
    soil_salinity_ec_dsm: float,
    accounting_1c_on_time_ratio: float = 0.92,
    ebitda_margin_pct: float = 28.0,
    debt_to_revenue_ratio: float = 0.25,
    expected_annual_revenue_usd: float = 90_000.0,
) -> AgroCreditReport:
    """Compute bank-grade Agro-Credit Score from 3-yr satellite + 1C/Didox telemetry."""
    mean_ndvi = float(np.mean(ndvi_3yr_history)) if ndvi_3yr_history else 0.45
    std_ndvi = float(np.std(ndvi_3yr_history)) if len(ndvi_3yr_history) > 1 else 0.08

    # 1. Satellite Yield Stability (0 - 300)
    sat_score = int(np.clip((mean_ndvi * 420.0) - (std_ndvi * 250.0), 80, 300))

    # 2. Soil & Ecological Sustainability (0 - 150)
    soil_score = int(np.clip(150.0 - max(0.0, soil_salinity_ec_dsm - 1.5) * 18.0, 40, 150))

    # 3. 1C / Didox Accounting Discipline (0 - 300)
    acct_score = int(
        np.clip(
            accounting_1c_on_time_ratio * 160.0
            + min(40.0, max(0.0, ebitda_margin_pct)) * 2.5
            + (1.0 - min(1.0, debt_to_revenue_ratio)) * 40.0,
            60,
            300,
        )
    )

    # 4. Scale & Collateral Resilience (0 - 200)
    scale_score = int(np.clip(60.0 + np.log1p(area_ha) * 32.0, 60, 200))

    total_score = int(np.clip(sat_score + soil_score + acct_score + scale_score, 300, 950))

    if total_score >= 820:
        tier, apr, limit_mult = "AAA", 12.5, 0.55
    elif total_score >= 740:
        tier, apr, limit_mult = "AA", 14.0, 0.45
    elif total_score >= 660:
        tier, apr, limit_mult = "A", 16.0, 0.35
    elif total_score >= 580:
        tier, apr, limit_mult = "BBB", 18.5, 0.25
    elif total_score >= 480:
        tier, apr, limit_mult = "BB", 21.0, 0.15
    else:
        tier, apr, limit_mult = "C", 24.5, 0.08

    return AgroCreditReport(
        parcel_id=parcel_id,
        agro_credit_score=total_score,
        risk_tier=tier,
        recommended_credit_limit_usd=round(expected_annual_revenue_usd * limit_mult, 2),
        suggested_apr_pct=apr,
        collateral_waiver_eligible=total_score >= 700,
        score_breakdown={
            "satellite_3yr_stability": sat_score,
            "soil_fertility_ec": soil_score,
            "accounting_1c_didox": acct_score,
            "scale_resilience": scale_score,
        },
    )


def evaluate_parametric_insurance(
    *,
    parcel_id: str,
    area_ha: float,
    policy_sum_insured_usd: float,
    temp_min_7d_c: float | None,
    temp_max_7d_c: float | None,
    water_deficit_7d_mm: float,
    ndvi_current: float,
    ndvi_3yr_baseline: float = 0.48,
) -> ParametricInsuranceTrigger:
    """Zero-commission satellite & weather parametric micro-insurance smart-trigger."""
    events: list[str] = []
    payout_ratio = 0.0

    # Trigger 1: Frost damage
    if temp_min_7d_c is not None and temp_min_7d_c <= -1.0:
        events.append(f"FROST_TRIGGER (Tmin={temp_min_7d_c}°C <= -1.0°C)")
        payout_ratio += 0.30

    # Trigger 2: Severe Heatwave
    if temp_max_7d_c is not None and temp_max_7d_c >= 41.0:
        events.append(f"HEATWAVE_TRIGGER (Tmax={temp_max_7d_c}°C >= 41.0°C)")
        payout_ratio += 0.20

    # Trigger 3: Acute Drought Deficit
    if water_deficit_7d_mm >= 35.0:
        events.append(f"DROUGHT_ET0_TRIGGER (Deficit={water_deficit_7d_mm}mm >= 35mm)")
        payout_ratio += 0.25

    # Trigger 4: Satellite NDVI Biomass Drop >= 25% below 3-yr seasonal baseline
    if ndvi_3yr_baseline > 0:
        drop_pct = ((ndvi_3yr_baseline - ndvi_current) / ndvi_3yr_baseline) * 100.0
        if drop_pct >= 25.0:
            events.append(
                f"SATELLITE_NDVI_ANOMALY_TRIGGER (Drop={drop_pct:.1f}% vs 3yr baseline {ndvi_3yr_baseline})"
            )
            payout_ratio += 0.20

    payout_ratio = min(0.85, payout_ratio)
    auto_payout = round(policy_sum_insured_usd * payout_ratio, 2)
    # Field commission savings (~$14/ha in manual loss-adjuster visits)
    commission_saved = round(area_ha * 14.0, 2)

    return ParametricInsuranceTrigger(
        parcel_id=parcel_id,
        policy_sum_insured_usd=round(policy_sum_insured_usd, 2),
        triggered=bool(events),
        trigger_events=events if events else ["NO_TRIGGER: Parcel within insured climate bounds"],
        payout_ratio_pct=round(payout_ratio * 100.0, 1),
        auto_payout_usd=auto_payout,
        inspection_commission_saved_usd=commission_saved,
    )
