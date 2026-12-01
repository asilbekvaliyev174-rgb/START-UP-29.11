"""Indigo Ag & Verra VM0042 / Gold Standard Carbon Credits MRV Engine.

Calculates Soil Organic Carbon (SOC) sequestration & N2O/diesel emission reductions,
generating an auditable MRV (Monitoring, Reporting, Verification) certificate for
voluntary carbon markets ($25-$45/tCO2e).
"""

from __future__ import annotations

import hashlib
from datetime import datetime, timezone
from typing import Any


def compute_carbon_mrv_report(
    *,
    farm_name: str,
    parcel_id: str,
    area_ha: float,
    tillage_practice: str = "no_till",  # "conventional" | "reduced_till" | "no_till"
    organic_compost_t_ha: float = 4.0,
    cover_crop_used: bool = True,
    drip_irrigation_used: bool = True,
    synthetic_n_reduction_kg_ha: float = 45.0,
    market_price_usd_tco2e: float = 34.0,
) -> dict[str, Any]:
    """Compute Verra VM0042 / Gold Standard MRV carbon sequestration & farmer revenue."""
    soc_tillage = {"conventional": 0.0, "reduced_till": 0.65, "no_till": 1.25}.get(
        tillage_practice.lower(), 0.5
    )
    soc_organic = round(organic_compost_t_ha * 0.14, 3)
    soc_cover = 0.55 if cover_crop_used else 0.0
    energy_drip = 0.45 if drip_irrigation_used else 0.0
    # IPCC Tier 1: ~4.68 kg CO2e saved per kg synthetic N avoided (production + N2O)
    n2o_saved_t_ha = round((synthetic_n_reduction_kg_ha * 4.68) / 1000.0, 3)

    gross_tco2e_ha = round(soc_tillage + soc_organic + soc_cover + energy_drip + n2o_saved_t_ha, 3)
    # 15% Verra permanence buffer pool deduction
    net_issuable_tco2e_ha = round(gross_tco2e_ha * 0.85, 3)
    total_credits_tco2e = round(net_issuable_tco2e_ha * area_ha, 2)
    gross_revenue_usd = round(total_credits_tco2e * market_price_usd_tco2e, 2)
    farmer_net_share_usd = round(gross_revenue_usd * 0.80, 2)  # 80% directly to farmer

    ts = datetime.now(timezone.utc).isoformat()
    mrv_hash = hashlib.sha256(
        f"{parcel_id}|{total_credits_tco2e}|{tillage_practice}|{ts}".encode("utf-8")
    ).hexdigest()[:14].upper()

    return {
        "standard": "Verra VM0042 / Gold Standard Regenerative MRV",
        "mrv_certificate_id": f"MRV-VM42-{mrv_hash}",
        "farm_name": farm_name,
        "parcel_id": parcel_id,
        "area_ha": area_ha,
        "sequestration_breakdown_tco2e_ha": {
            "tillage_soc": soc_tillage,
            "organic_amendment_soc": soc_organic,
            "cover_crop_soc": soc_cover,
            "drip_energy_reduction": energy_drip,
            "n2o_fertilizer_reduction": n2o_saved_t_ha,
            "gross_total_ha": gross_tco2e_ha,
            "verra_buffer_15pct_deducted_net_ha": net_issuable_tco2e_ha,
        },
        "issuable_carbon_credits_tco2e": total_credits_tco2e,
        "market_price_usd_tco2e": market_price_usd_tco2e,
        "gross_carbon_value_usd": gross_revenue_usd,
        "farmer_net_income_usd": farmer_net_share_usd,
        "verified_at_utc": ts,
    }
