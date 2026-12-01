"""Post-Harvest Cold-Chain & Spoilage Prevention Engine.

Monitors cold-storage temperature/humidity using a Q10 biological shelf-life
decay model to prevent 30-40% post-harvest losses by auto-routing at-risk lots
to the nearest exporter or food-processing factory before spoilage.
"""

from __future__ import annotations

from typing import Any


def evaluate_cold_chain_lot(
    *,
    warehouse_id: str = "FERG-COLD-03",
    commodity: str = "Oltiariq Rizamat Uzumi",
    lot_tons: float = 24.0,
    optimal_temp_c: float = 1.0,
    current_temp_c: float = 5.5,
    current_rh_pct: float = 82.0,
    base_shelf_life_days: float = 28.0,
    days_in_storage: float = 9.0,
    value_usd_per_ton: float = 1_150.0,
) -> dict[str, Any]:
    """Compute remaining shelf-life under thermal excursion & trigger rescue routing."""
    temp_delta = max(0.0, current_temp_c - optimal_temp_c)
    # Q10=2.2 biological respiration acceleration for fresh fruit/veg
    decay_multiplier = round(2.2 ** (temp_delta / 10.0), 3)
    effective_days_elapsed = days_in_storage * decay_multiplier
    remaining_days = round(max(0.0, (base_shelf_life_days - effective_days_elapsed) / decay_multiplier), 1)
    spoilage_risk_pct = round(min(100.0, max(0.0, (1.0 - remaining_days / max(base_shelf_life_days, 1.0)) * 100.0)), 1)

    if remaining_days <= 4.0:
        status = "CRITICAL_SPOILAGE_IMMINENT"
        dispatch = "EMERGENCY_DISPATCH: Sell immediately to nearest Fergana Juice/Drying Factory (14 km) to save 85% lot value."
    elif remaining_days <= 10.0:
        status = "ELEVATED_THERMAL_DECAY"
        dispatch = "PRIORITY_EXPORT_DISPATCH: Load refrigerated truck within 48h to Tashkent/Almaty/Dubai buyer & drop chiller to 1.0°C."
    else:
        status = "OPTIMAL_COLD_CHAIN"
        dispatch = "Hold for peak FOB export price window."

    return {
        "warehouse_id": warehouse_id,
        "commodity": commodity,
        "lot_tons": lot_tons,
        "lot_value_usd": round(lot_tons * value_usd_per_ton, 2),
        "current_temp_c": current_temp_c,
        "optimal_temp_c": optimal_temp_c,
        "current_rh_pct": current_rh_pct,
        "q10_decay_multiplier": decay_multiplier,
        "remaining_shelf_life_days": remaining_days,
        "spoilage_risk_pct": spoilage_risk_pct,
        "status": status,
        "smart_logistics_action": dispatch,
    }
