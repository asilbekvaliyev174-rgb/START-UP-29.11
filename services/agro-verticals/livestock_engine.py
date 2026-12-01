"""Livestock & Dairy Optimization Engine (Israel Afimilk / Netherlands Lely Inspired).

Computes optimal Total Mixed Ration (TMR) dry-matter intake, protein/energy balance,
breeding readiness windows, and per-liter milk unit economics for cattle & sheep farms.
"""

from __future__ import annotations

from typing import Any


def optimize_livestock_ration(
    *,
    farm_name: str,
    herd_size: int,
    animal_type: str = "dairy_cow",
    avg_weight_kg: float = 600.0,
    daily_milk_yield_l: float = 26.0,
    milk_price_usd_l: float = 0.42,
    feed_cost_usd_kg_dm: float = 0.24,
) -> dict[str, Any]:
    """Calculate optimal daily TMR ration, breeding alert, and dairy margin."""
    # Dry Matter Intake (DMI) ~ 2.0% body weight + 0.33 kg per liter milk
    dmi_kg_head = round(avg_weight_kg * 0.02 + daily_milk_yield_l * 0.33, 2)
    crude_protein_pct = 16.8 if daily_milk_yield_l >= 25.0 else 14.5
    forage_kg = round(dmi_kg_head * 0.55, 2)
    concentrate_kg = round(dmi_kg_head * 0.42, 2)
    mineral_premix_kg = round(dmi_kg_head * 0.03, 2)

    daily_feed_cost_head = round(dmi_kg_head * feed_cost_usd_kg_dm, 2)
    daily_milk_rev_head = round(daily_milk_yield_l * milk_price_usd_l, 2)
    iofc_head = round(daily_milk_rev_head - daily_feed_cost_head, 2)  # Income Over Feed Cost
    monthly_herd_profit_usd = round(iofc_head * herd_size * 30.0, 2)

    return {
        "farm_name": farm_name,
        "animal_type": animal_type,
        "herd_size": herd_size,
        "optimal_tmr_per_head_kg_dm": {
            "total_dmi_kg": dmi_kg_head,
            "forage_silage_alfalfa_kg": forage_kg,
            "grain_protein_concentrate_kg": concentrate_kg,
            "mineral_vitamin_premix_kg": mineral_premix_kg,
            "target_crude_protein_pct": crude_protein_pct,
        },
        "unit_economics_usd": {
            "daily_feed_cost_per_head": daily_feed_cost_head,
            "daily_milk_revenue_per_head": daily_milk_rev_head,
            "income_over_feed_cost_per_head": iofc_head,
            "projected_30d_herd_margin_usd": monthly_herd_profit_usd,
        },
        "breeding_genetics_note": (
            "Optimal artificial insemination window: 60–85 days post-calving; "
            "track somatic cell count (<200k/mL) for EU/GCC dairy export grade."
        ),
    }
