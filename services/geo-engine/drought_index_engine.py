"""Global Weather Derivatives & WMO/FAO Drought Index Engine (SPI, VCI, TCI, VHI).

Implements international Standardized Precipitation Index (SPI) and Vegetation
Health Index (VHI = 0.5*VCI + 0.5*TCI) for global climate risk & weather derivatives.
"""

from __future__ import annotations

from typing import Any


def compute_global_drought_indices(
    *,
    region: str = "Sirdaryo Basin",
    precip_observed_mm: float = 38.0,
    precip_historical_mean_mm: float = 85.0,
    precip_historical_std_mm: float = 28.0,
    ndvi_current: float = 0.34,
    ndvi_min_hist: float = 0.14,
    ndvi_max_hist: float = 0.76,
    lst_current_c: float = 36.5,
    lst_min_hist_c: float = 22.0,
    lst_max_hist_c: float = 42.0,
) -> dict[str, Any]:
    """Compute WMO SPI, VCI, TCI, and VHI drought severity classification."""
    # Standardized Precipitation Index (SPI)
    spi = round((precip_observed_mm - precip_historical_mean_mm) / max(precip_historical_std_mm, 1.0), 2)

    # Vegetation Condition Index (VCI: 0 - 100)
    vci = round(max(0.0, min(100.0, ((ndvi_current - ndvi_min_hist) / max(ndvi_max_hist - ndvi_min_hist, 0.01)) * 100.0)), 1)

    # Temperature Condition Index (TCI: 0 - 100; higher temp = lower TCI)
    tci = round(max(0.0, min(100.0, ((lst_max_hist_c - lst_current_c) / max(lst_max_hist_c - lst_min_hist_c, 0.01)) * 100.0)), 1)

    # Vegetation Health Index (VHI)
    vhi = round(0.5 * vci + 0.5 * tci, 1)

    if spi <= -2.0 or vhi < 15.0:
        drought_class = "EXTREME_DROUGHT_D4"
        derivative_triggered = True
    elif spi <= -1.5 or vhi < 25.0:
        drought_class = "SEVERE_DROUGHT_D3"
        derivative_triggered = True
    elif spi <= -1.0 or vhi < 35.0:
        drought_class = "MODERATE_DROUGHT_D2"
        derivative_triggered = False
    else:
        drought_class = "NORMAL_OR_MILD"
        derivative_triggered = False

    return {
        "standard": "WMO SPI & FAO/NOAA VCI-TCI-VHI Drought Framework",
        "region": region,
        "spi_index": spi,
        "vci_pct": vci,
        "tci_pct": tci,
        "vhi_index": vhi,
        "drought_classification": drought_class,
        "weather_derivative_payout_triggered": derivative_triggered,
    }
