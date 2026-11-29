"""Engine 2: Zero-Hardware Virtual IoT Sensor Synthesis (10x10m Pixel Grid).

Replaces $500-$1,000/ha physical soil probes by fusing Sentinel-2 multispectral
indices (NDVI, NDWI, NDMI, NDSI soil salinity) with microclimate telemetry to
produce virtual soil moisture, EC salinity (dS/m), and canopy heat stress.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any

import numpy as np


@dataclass
class VirtualIoTReading:
    parcel_id: str
    resolution_m: int
    pixel_count_10m: int
    virtual_soil_moisture_pct: float
    virtual_soil_salinity_ec_dsm: float
    salinity_class: str
    canopy_heat_stress_index: float  # 0 - 100
    ndmi_estimated: float
    ndsi_salinity_index: float
    hardware_capex_saved_usd: float
    zone_alerts: list[str]

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def synthesize_virtual_iot_sensors(
    *,
    parcel_id: str,
    area_ha: float,
    ndvi: float,
    ndwi: float,
    surface_soil_moisture_m3: float | None = None,
    temp_max_c: float | None = None,
    et0_7d_mm: float | None = None,
    hardware_cost_per_ha_usd: float = 750.0,
) -> VirtualIoTReading:
    """Fuse satellite spectral indices & microclimate into 10x10m virtual IoT telemetry."""
    # 1 ha = 10,000 m^2 = 100 pixels at 10m x 10m Sentinel-2 resolution
    pixel_count_10m = int(round(area_ha * 100))

    # Estimate NDMI (Normalized Difference Moisture Index) & NDSI (Salinity Index)
    ndmi_est = round(float(np.clip(0.55 * ndvi + 0.45 * ndwi, -1.0, 1.0)), 4)
    # Higher bare-soil dryness + low vegetation correlates with surface salt crust reflectance
    ndsi_est = round(float(np.clip(0.32 - 0.35 * ndvi - 0.25 * ndwi, -0.5, 0.85)), 4)

    # Calibrate volumetric soil moisture (%) from Open-Meteo surface moisture + NDMI
    base_sm_pct = (surface_soil_moisture_m3 * 100.0) if surface_soil_moisture_m3 is not None else 24.0
    virtual_sm_pct = round(float(np.clip(0.65 * base_sm_pct + 0.35 * ((ndmi_est + 0.5) * 35.0), 5.0, 60.0)), 1)

    # Estimate Soil Electrical Conductivity EC (dS/m) from NDSI
    ec_dsm = round(float(np.clip(1.2 + max(0.0, ndsi_est) * 9.5, 0.5, 12.0)), 2)
    if ec_dsm < 2.0:
        salinity_class = "NON_SALINE"
    elif ec_dsm < 4.0:
        salinity_class = "SLIGHTLY_SALINE"
    elif ec_dsm < 8.0:
        salinity_class = "MODERATELY_SALINE"
    else:
        salinity_class = "STRONGLY_SALINE"

    # Canopy Heat Stress Index (0 - 100)
    tmax = temp_max_c if temp_max_c is not None else 26.0
    et0_daily = (et0_7d_mm / 7.0) if et0_7d_mm is not None else 3.5
    thermal_stress = float(
        np.clip(
            max(0.0, (tmax - 20.0) * 2.4) + max(0.0, (25.0 - virtual_sm_pct) * 1.5) + et0_daily * 3.0,
            0.0,
            100.0,
        )
    )
    thermal_stress = round(thermal_stress, 1)

    alerts: list[str] = []
    if virtual_sm_pct < 18.0:
        alerts.append("LOW_ROOTZONE_MOISTURE: Trigger precision drip cycle")
    if ec_dsm >= 4.0:
        alerts.append(f"SALINITY_WARNING ({ec_dsm} dS/m): Apply gypsum/organic leaching protocol")
    if thermal_stress >= 60.0:
        alerts.append(f"HEAT_STRESS_ALERT ({thermal_stress}/100): Shift irrigation to pre-dawn window")
    if not alerts:
        alerts.append("NOMINAL: All virtual 10m sensor layers within agronomic thresholds")

    return VirtualIoTReading(
        parcel_id=parcel_id,
        resolution_m=10,
        pixel_count_10m=pixel_count_10m,
        virtual_soil_moisture_pct=virtual_sm_pct,
        virtual_soil_salinity_ec_dsm=ec_dsm,
        salinity_class=salinity_class,
        canopy_heat_stress_index=thermal_stress,
        ndmi_estimated=ndmi_est,
        ndsi_salinity_index=ndsi_est,
        hardware_capex_saved_usd=round(area_ha * hardware_cost_per_ha_usd, 2),
        zone_alerts=alerts,
    )
