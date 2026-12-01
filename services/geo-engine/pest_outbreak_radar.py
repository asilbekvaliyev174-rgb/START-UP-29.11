"""Taranis & FAO Locust Watch Inspired AI Pest & Locust Early-Warning Radar (7-14 Days).

Fuses temperature, relative humidity, wind vector, and neighboring camera
detections into an epidemic spread forecast & regional heatmap alert.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any


def evaluate_pest_outbreak_radar(
    *,
    region: str = "Farg'ona vodiysi",
    temp_c: float = 28.5,
    rh_pct: float = 72.0,
    wind_speed_kmh: float = 18.0,
    wind_direction_deg: float = 245.0,
    neighbor_camera_detections: int = 4,
    pest_species: str = "Moroccan Locust / Cotton Bollworm",
) -> dict[str, Any]:
    """Forecast 7-14 day pest/locust/fungal outbreak risk & downwind spread radius."""
    # Environmental suitability score (0 - 100)
    temp_score = 35.0 if 24.0 <= temp_c <= 35.0 else (20.0 if 18.0 <= temp_c < 24.0 else 8.0)
    rh_score = 30.0 if rh_pct >= 65.0 else (18.0 if rh_pct >= 45.0 else 10.0)
    detection_score = min(35.0, neighbor_camera_detections * 8.5)
    risk_score = round(min(100.0, temp_score + rh_score + detection_score), 1)

    if risk_score >= 75.0:
        alert_level = "CRITICAL_EPIDEMIC_WARNING"
        lead_days = 7
    elif risk_score >= 50.0:
        alert_level = "ELEVATED_WATCH"
        lead_days = 10
    else:
        alert_level = "LOW_MONITORING"
        lead_days = 14

    spread_radius_km = round(max(3.0, (wind_speed_kmh * 0.45) + (risk_score * 0.18)), 1)
    # Cardinal downwind vector
    dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
    downwind_cardinal = dirs[int(((wind_direction_deg + 180) % 360) / 45.0) % 8]

    return {
        "engine": "FAO Locust Watch & Taranis Epidemic Radar",
        "region": region,
        "pest_species": pest_species,
        "outbreak_risk_score": risk_score,
        "alert_level": alert_level,
        "forecast_lead_time_days": lead_days,
        "downwind_spread_vector": downwind_cardinal,
        "projected_spread_radius_km": spread_radius_km,
        "recommended_ipm_action": (
            "Deploy EU MRL-safe Bacillus thuringiensis (2.0 kg/ha) perimeter barrier & notify Ministry Plant Quarantine."
            if risk_score >= 50.0
            else "Continue weekly pheromone trap & drone scouting."
        ),
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
    }
