"""Agent_Satellite_Geo: Satellite Earth Observation, OpenET/ET0 & Contour Prescription Agent."""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

SERVICES_DIR = Path(__file__).resolve().parents[2]
for sub in ("ai-core", "geo-engine"):
    p = str(SERVICES_DIR / sub)
    if p not in sys.path:
        sys.path.insert(0, p)

from satellite_connector import fetch_agro_weather_et0, fetch_sentinel2_scene
from virtual_sensors import synthesize_virtual_iot_sensors


class Agent_Satellite_Geo:
    """Computes live NDVI/NDWI, virtual soil salinity, and per-contour water & fertilizer norms."""

    name = "Agent_Satellite_Geo"
    role = "Satellite & Geospatial Hydro-Agronomy Engineer"

    def analyze_contour(
        self,
        *,
        parcel_id: str,
        lat: float,
        lon: float,
        area_ha: float,
        crop_type: str = "Winter Wheat",
    ) -> dict[str, Any]:
        sat = fetch_sentinel2_scene(lat, lon)
        wx = fetch_agro_weather_et0(lat, lon)
        ndvi = sat["ndvi_live"] if sat.get("ndvi_live") is not None else 0.38
        ndwi = sat["ndwi_live"] if sat.get("ndwi_live") is not None else -0.10

        viot = synthesize_virtual_iot_sensors(
            parcel_id=parcel_id,
            area_ha=area_ha,
            ndvi=ndvi,
            ndwi=ndwi,
            surface_soil_moisture_m3=wx.get("soil_moisture_0_1cm"),
            temp_max_c=wx.get("temp_max_7d_c"),
            et0_7d_mm=wx.get("et0_7d_mm"),
        )

        # Contour-specific water (m3/ha) & nitrogen/gypsum prescription
        base_water_m3_ha = float(wx.get("recommended_irrigation_m3_ha") or 0.0)
        if base_water_m3_ha == 0.0 and ndwi < -0.10:
            base_water_m3_ha = 320.0
        n_norm_kg_ha = 95.0 if ndvi < 0.35 else (65.0 if ndvi < 0.55 else 35.0)
        gypsum_kg_ha = 1_500.0 if viot.virtual_soil_salinity_ec_dsm >= 4.0 else 0.0

        return {
            "agent": self.name,
            "parcel_id": parcel_id,
            "crop_type": crop_type,
            "area_ha": area_ha,
            "sentinel2_live": sat,
            "weather_openet_et0": wx,
            "virtual_iot_10m": viot.to_dict(),
            "contour_prescription": {
                "water_norm_m3_per_ha": base_water_m3_ha,
                "total_water_m3": round(base_water_m3_ha * area_ha, 1),
                "nitrogen_norm_kg_per_ha": n_norm_kg_ha,
                "gypsum_salinity_amendment_kg_per_ha": gypsum_kg_ha,
            },
        }
