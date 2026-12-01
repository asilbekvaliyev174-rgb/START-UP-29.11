"""Orchard Export Calibration & Dutch-Style Greenhouse Microclimate Engine.

1. Orchard: Frost early warning + fruit size/Brix export grading (EU/UAE Class I).
2. Greenhouse (Netherlands Priva-inspired): Vapor Pressure Deficit (VPD), CO2 ppm
   enrichment, and HVAC/ventilation setpoints for maximum yield per m2.
"""

from __future__ import annotations

import math
from typing import Any


def compute_greenhouse_and_orchard_control(
    *,
    facility_name: str,
    facility_type: str = "greenhouse",  # "greenhouse" | "orchard"
    temp_c: float = 23.5,
    rh_pct: float = 68.0,
    co2_ppm: float = 650.0,
    forecast_min_temp_c: float = 1.5,
    fruit_brix: float = 17.5,
    fruit_caliber_mm: float = 26.0,
) -> dict[str, Any]:
    """Compute VPD, CO2 enrichment, orchard frost alert, and export grade."""
    # Saturation Vapor Pressure (kPa) & Vapor Pressure Deficit (VPD)
    svp = 0.6108 * math.exp((17.27 * temp_c) / (temp_c + 237.3))
    vpd_kpa = round(svp * (1.0 - max(5.0, min(100.0, rh_pct)) / 100.0), 3)

    if vpd_kpa < 0.45:
        vpd_status = "TOO_HUMID_FUNGAL_RISK: Increase venting & air circulation"
    elif vpd_kpa <= 1.25:
        vpd_status = "OPTIMAL_TRANSPIRATION_ZONE (0.45-1.25 kPa)"
    else:
        vpd_status = "HIGH_VPD_STOMATAL_CLOSURE: Activate misting/fogging"

    co2_action = (
        "INJECT_CO2_TO_900_PPM (+18% photosynthesis gain)"
        if co2_ppm < 800.0
        else "CO2_OPTIMAL"
    )

    # Orchard frost & export calibration
    frost_risk = forecast_min_temp_c <= 0.5
    frost_action = (
        f"CRITICAL FROST ALERT ({forecast_min_temp_c}°C): Activate anti-frost sprinklers / wind machines"
        if frost_risk
        else f"NO_FROST_RISK (Forecast Tmin={forecast_min_temp_c}°C)"
    )

    if fruit_brix >= 16.0 and fruit_caliber_mm >= 24.0:
        export_grade = "EU_UAE_PREMIUM_EXTRA_CLASS (+35% FOB price)"
    elif fruit_brix >= 13.0 and fruit_caliber_mm >= 20.0:
        export_grade = "CLASS_I_EXPORT_READY"
    else:
        export_grade = "DOMESTIC_PROCESSING_GRADE"

    return {
        "facility_name": facility_name,
        "facility_type": facility_type,
        "greenhouse_microclimate": {
            "temp_c": temp_c,
            "rh_pct": rh_pct,
            "vpd_kpa": vpd_kpa,
            "vpd_status": vpd_status,
            "co2_ppm": co2_ppm,
            "co2_recommendation": co2_action,
        },
        "orchard_export_intelligence": {
            "frost_alert": frost_risk,
            "frost_action": frost_action,
            "fruit_brix": fruit_brix,
            "fruit_caliber_mm": fruit_caliber_mm,
            "export_grade": export_grade,
        },
    }
