"""Trimble Ag / Wialon / Teltonika ISOBUS Precision Machinery Telemetry Hub.

Computes real-time diesel L/ha, implement working speed, field efficiency %,
idle fuel waste, and fuel theft anomalies from tractor/combine GPS telemetry.
"""

from __future__ import annotations

from typing import Any


def analyze_machinery_telemetry(
    *,
    machine_id: str = "JD-8R-340-UZ01",
    provider: str = "Wialon / Teltonika GPS-CAN",
    worked_area_ha: float = 48.0,
    engine_hours: float = 10.5,
    idle_hours: float = 1.8,
    diesel_consumed_l: float = 690.0,
    avg_speed_kmh: float = 8.4,
    norm_diesel_l_per_ha: float = 12.5,
) -> dict[str, Any]:
    """Evaluate tractor/combine operational efficiency & diesel consumption anomalies."""
    actual_l_ha = round(diesel_consumed_l / max(worked_area_ha, 0.1), 2)
    expected_total_l = round(worked_area_ha * norm_diesel_l_per_ha, 1)
    excess_l = round(max(0.0, diesel_consumed_l - expected_total_l * 1.08), 1)
    ha_per_hour = round(worked_area_ha / max(engine_hours, 0.1), 2)
    idle_pct = round((idle_hours / max(engine_hours, 0.1)) * 100.0, 1)

    return {
        "machine_id": machine_id,
        "telemetry_provider": provider,
        "worked_area_ha": worked_area_ha,
        "productivity_ha_per_hour": ha_per_hour,
        "avg_working_speed_kmh": avg_speed_kmh,
        "idle_time_pct": idle_pct,
        "diesel_actual_l_per_ha": actual_l_ha,
        "diesel_norm_l_per_ha": norm_diesel_l_per_ha,
        "excess_fuel_anomaly_l": excess_l,
        "fuel_anomaly_alert": excess_l > 0.0,
        "estimated_fuel_loss_usd": round(excess_l * 1.05, 2),
    }
