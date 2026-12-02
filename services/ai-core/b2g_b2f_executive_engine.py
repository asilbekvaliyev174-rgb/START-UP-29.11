"""Enterprise B2G (Ministry & Regional Hokimiyat) and B2F (Bank Credit Scoring & Parametric Insurance) Engine.

Benchmarked against Satellogic Government Solutions, Climate FieldView Enterprise,
and World Bank / FAO National Agri-Monitoring frameworks.
"""

from __future__ import annotations

import hashlib
from typing import Any

REGIONAL_AUDIT_DATA: list[dict[str, Any]] = [
    {
        "region": "Farg‘ona viloyati",
        "planned_ha": 248000,
        "satellite_fact_ha": 244100,
        "discrepancy_pct": -1.6,
        "water_deficit_pct": 11.4,
        "outbreak_risk_score": 42,
        "subsidy_allocated_bln_uzs": 148.5,
        "subsidy_verified_pct": 94.2,
        "ndvi_growth_pct": 16.8,
        "risk_tier": "YASHIL",
    },
    {
        "region": "Toshkent viloyati",
        "planned_ha": 215000,
        "satellite_fact_ha": 209800,
        "discrepancy_pct": -2.4,
        "water_deficit_pct": 14.2,
        "outbreak_risk_score": 68,
        "subsidy_allocated_bln_uzs": 132.0,
        "subsidy_verified_pct": 91.0,
        "ndvi_growth_pct": 14.1,
        "risk_tier": "SARIQ",
    },
    {
        "region": "Samarqand viloyati",
        "planned_ha": 312000,
        "satellite_fact_ha": 302400,
        "discrepancy_pct": -3.1,
        "water_deficit_pct": 17.8,
        "outbreak_risk_score": 51,
        "subsidy_allocated_bln_uzs": 164.0,
        "subsidy_verified_pct": 88.6,
        "ndvi_growth_pct": 12.9,
        "risk_tier": "SARIQ",
    },
    {
        "region": "Buxoro viloyati",
        "planned_ha": 196000,
        "satellite_fact_ha": 182900,
        "discrepancy_pct": -6.7,
        "water_deficit_pct": 29.5,
        "outbreak_risk_score": 79,
        "subsidy_allocated_bln_uzs": 121.0,
        "subsidy_verified_pct": 76.4,
        "ndvi_growth_pct": 7.2,
        "risk_tier": "QIZIL",
    },
    {
        "region": "Qashqadaryo viloyati",
        "planned_ha": 384000,
        "satellite_fact_ha": 362100,
        "discrepancy_pct": -5.7,
        "water_deficit_pct": 26.8,
        "outbreak_risk_score": 74,
        "subsidy_allocated_bln_uzs": 175.0,
        "subsidy_verified_pct": 79.8,
        "ndvi_growth_pct": 8.6,
        "risk_tier": "QIZIL",
    },
    {
        "region": "Xorazm viloyati",
        "planned_ha": 178000,
        "satellite_fact_ha": 164800,
        "discrepancy_pct": -7.4,
        "water_deficit_pct": 33.1,
        "outbreak_risk_score": 82,
        "subsidy_allocated_bln_uzs": 109.5,
        "subsidy_verified_pct": 73.5,
        "ndvi_growth_pct": 6.4,
        "risk_tier": "QIZIL",
    },
]


def get_b2g_ministry_executive() -> dict[str, Any]:
    """Return national/regional Plan vs Satellite Fact audit, Food Security Index, and Subsidy ROI."""
    total_planned = sum(r["planned_ha"] for r in REGIONAL_AUDIT_DATA)
    total_fact = sum(r["satellite_fact_ha"] for r in REGIONAL_AUDIT_DATA)
    pripiska_ha = total_planned - total_fact
    total_sub = round(sum(r["subsidy_allocated_bln_uzs"] for r in REGIONAL_AUDIT_DATA), 1)
    weighted_verified = round(
        sum(r["subsidy_allocated_bln_uzs"] * (r["subsidy_verified_pct"] / 100.0) for r in REGIONAL_AUDIT_DATA),
        1,
    )
    flagged_sub = round(total_sub - weighted_verified, 1)

    return {
        "food_security_index": 86.4,
        "total_planned_ha": total_planned,
        "total_satellite_fact_ha": total_fact,
        "unverified_gap_ha": pripiska_ha,
        "subsidy_total_bln_uzs": total_sub,
        "subsidy_verified_bln_uzs": weighted_verified,
        "subsidy_flagged_bln_uzs": flagged_sub,
        "red_zone_regions": [r["region"] for r in REGIONAL_AUDIT_DATA if r["risk_tier"] == "QIZIL"],
        "regions": REGIONAL_AUDIT_DATA,
    }


def compute_b2f_agri_credit_score(
    *,
    ndvi_3yr_stability_pct: float = 84.0,
    water_security_pct: float = 88.0,
    agronomy_discipline_pct: float = 82.0,
    expected_harvest_usd: float = 420000.0,
    requested_loan_usd: float = 180000.0,
) -> dict[str, Any]:
    """Compute Bank Agri-Credit Score (0-100) from 3-year NDVI, water, discipline, and DSCR."""
    coverage_ratio = expected_harvest_usd / max(1.0, requested_loan_usd)
    dscr_score = min(100.0, max(20.0, (coverage_ratio / 2.5) * 100.0))

    score = round(
        0.35 * min(100.0, max(0.0, ndvi_3yr_stability_pct))
        + 0.25 * min(100.0, max(0.0, water_security_pct))
        + 0.20 * min(100.0, max(0.0, agronomy_discipline_pct))
        + 0.20 * dscr_score,
        1,
    )

    if score >= 85:
        grade, rate, npl = "AAA", 14.0, 1.4
    elif score >= 75:
        grade, rate, npl = "AA", 16.0, 2.8
    elif score >= 65:
        grade, rate, npl = "A", 18.5, 4.9
    elif score >= 55:
        grade, rate, npl = "BBB", 21.0, 8.5
    else:
        grade, rate, npl = "BB / HIGH RISK", 25.0, 16.2

    max_limit_usd = round(expected_harvest_usd * (0.55 if score >= 75 else 0.42 if score >= 60 else 0.25), 0)
    approved = score >= 60 and requested_loan_usd <= max_limit_usd

    return {
        "agri_credit_score": score,
        "grade": grade,
        "approved": approved,
        "decision": "TASDIQLANDI (IMTIYOZLI)" if score >= 75 and approved else ("TASDIQLANDI" if approved else "QO‘SHIMCHA GAROV TALAB ETILADI"),
        "recommended_interest_pct": rate,
        "max_credit_limit_usd": max_limit_usd,
        "dscr_coverage": round(coverage_ratio, 2),
        "npl_probability_pct": npl,
    }


def compute_parametric_insurance_payout(
    *,
    peril: str = "drought",
    insured_sum_usd: float = 250000.0,
    index_drop_pct: float = 28.0,
    deductible_pct: float = 10.0,
) -> dict[str, Any]:
    """Satellite-verified parametric agro-insurance trigger & automatic payout calculator."""
    trigger_met = index_drop_pct > deductible_pct
    net_loss_pct = round(max(0.0, min(100.0, index_drop_pct - deductible_pct)), 1)
    payout_usd = round(insured_sum_usd * (net_loss_pct / 100.0), 0) if trigger_met else 0.0
    proof_hash = hashlib.sha256(
        f"{peril}:{insured_sum_usd}:{index_drop_pct}:{payout_usd}".encode("utf-8")
    ).hexdigest()[:16].upper()

    return {
        "peril": peril,
        "trigger_met": trigger_met,
        "verified_index_drop_pct": index_drop_pct,
        "deductible_pct": deductible_pct,
        "payable_loss_pct": net_loss_pct,
        "automatic_payout_usd": payout_usd,
        "settlement_sla": "24 soat (Sun’iy yo‘ldosh avtomatik dalolatnoma)" if trigger_met else "Trigger ishga tushmadi",
        "satellite_proof_hash": f"S2-CLAIM-{proof_hash}",
    }
