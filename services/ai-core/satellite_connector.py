"""Live Satellite (Sentinel-2 L2A STAC) & Agro-Climate (Open-Meteo ET0) Connector.

Fetches real Sentinel-2 L2A scenes from Element84 Earth Search STAC, samples
Red/NIR/Green COG windows via rasterio to compute live NDVI/NDWI, and retrieves
7-day FAO-56 Evapotranspiration (ET0), precipitation, soil moisture, and frost
risk for any parcel coordinate globally.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any

import numpy as np
import rasterio
import requests
from pystac_client import Client
from pyproj import Transformer
from rasterio.windows import Window

STAC_URL = "https://earth-search.aws.element84.com/v1"
OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"


def _sample_cog_window(href: str, lat: float, lon: float, size: int = 16) -> np.ndarray | None:
    """Read a small pixel window around (lat, lon) from a remote Cloud-Optimized GeoTIFF."""
    env_opts = {
        "GDAL_DISABLE_READDIR_ON_OPEN": "EMPTY_DIR",
        "CPL_VSIL_CURL_ALLOWED_EXTENSIONS": ".tif,.TIF,.tiff",
        "GDAL_HTTP_TIMEOUT": "12",
        "GDAL_HTTP_CONNECTTIMEOUT": "8",
    }
    try:
        with rasterio.Env(**env_opts):
            with rasterio.open(href) as src:
                transformer = Transformer.from_crs("EPSG:4326", src.crs, always_xy=True)
                x, y = transformer.transform(lon, lat)
                row, col = src.index(x, y)
                half = size // 2
                col_off = max(0, min(col - half, src.width - size))
                row_off = max(0, min(row - half, src.height - size))
                data = src.read(1, window=Window(col_off, row_off, size, size)).astype(float)
                # Sentinel-2 L2A reflectance is scaled by 10000
                valid = data[data > 0]
                if valid.size == 0:
                    return None
                return data / 10000.0
    except Exception:
        return None


def fetch_sentinel2_scene(
    lat: float,
    lon: float,
    *,
    days_back: int = 60,
    max_cloud_cover: int = 35,
    sample_pixels: bool = True,
) -> dict[str, Any]:
    """Query Element84 Earth Search STAC for the cleanest recent Sentinel-2 L2A scene."""
    end_dt = datetime.now(timezone.utc)
    start_dt = end_dt - timedelta(days=days_back)
    date_range = f"{start_dt.strftime('%Y-%m-%d')}/{end_dt.strftime('%Y-%m-%d')}"
    bbox = [lon - 0.005, lat - 0.005, lon + 0.005, lat + 0.005]

    try:
        catalog = Client.open(STAC_URL)
        search = catalog.search(
            collections=["sentinel-2-l2a"],
            bbox=bbox,
            datetime=date_range,
            query={"eo:cloud_cover": {"lt": max_cloud_cover}},
            max_items=8,
        )
        items = list(search.items())
        if not items:
            return {
                "source": "sentinel-2-l2a (no cloud-free scene found)",
                "scene_found": False,
                "ndvi_live": None,
                "ndwi_live": None,
            }

        # Sort by lowest cloud cover first, then newest
        items.sort(
            key=lambda it: (
                float(it.properties.get("eo:cloud_cover", 100.0)),
                -(it.datetime.timestamp() if it.datetime else 0.0),
            )
        )
        best = items[0]
        assets = best.assets
        red_href = assets["red"].href if "red" in assets else None
        nir_href = assets["nir"].href if "nir" in assets else None
        green_href = assets["green"].href if "green" in assets else None

        ndvi_live: float | None = None
        ndwi_live: float | None = None

        if sample_pixels and red_href and nir_href:
            red_arr = _sample_cog_window(red_href, lat, lon)
            nir_arr = _sample_cog_window(nir_href, lat, lon)
            if red_arr is not None and nir_arr is not None:
                denom = nir_arr + red_arr
                ndvi_mat = np.where(denom == 0, 0.0, (nir_arr - red_arr) / denom)
                ndvi_live = round(float(np.clip(np.nanmean(ndvi_mat), -1.0, 1.0)), 4)

            if green_href and nir_arr is not None:
                green_arr = _sample_cog_window(green_href, lat, lon)
                if green_arr is not None:
                    denom_w = green_arr + nir_arr
                    ndwi_mat = np.where(denom_w == 0, 0.0, (green_arr - nir_arr) / denom_w)
                    ndwi_live = round(float(np.clip(np.nanmean(ndwi_mat), -1.0, 1.0)), 4)

        return {
            "source": "ESA Sentinel-2 L2A (Element84 Earth Search STAC)",
            "scene_found": True,
            "scene_id": best.id,
            "acquired_utc": best.datetime.isoformat() if best.datetime else None,
            "cloud_cover_pct": round(float(best.properties.get("eo:cloud_cover", 0.0)), 2),
            "platform": best.properties.get("platform"),
            "ndvi_live": ndvi_live,
            "ndwi_live": ndwi_live,
            "pixel_sampled": ndvi_live is not None,
        }
    except Exception as exc:
        return {
            "source": "sentinel-2-l2a (fallback)",
            "scene_found": False,
            "error": str(exc),
            "ndvi_live": None,
            "ndwi_live": None,
        }


def fetch_agro_weather_et0(lat: float, lon: float) -> dict[str, Any]:
    """Fetch 7-day agro-climate forecast, FAO-56 ET0, soil moisture, and frost/drought risk."""
    params = {
        "latitude": lat,
        "longitude": lon,
        "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum,et0_fao_evapotranspiration",
        "hourly": "soil_moisture_0_to_1cm,soil_moisture_3_to_9cm",
        "forecast_days": 7,
        "timezone": "UTC",
    }
    try:
        resp = requests.get(OPEN_METEO_URL, params=params, timeout=12)
        resp.raise_for_status()
        data = resp.json()
        daily = data.get("daily", {})
        hourly = data.get("hourly", {})

        et0_vals = [float(v) for v in daily.get("et0_fao_evapotranspiration", []) if v is not None]
        precip_vals = [float(v) for v in daily.get("precipitation_sum", []) if v is not None]
        tmin_vals = [float(v) for v in daily.get("temperature_2m_min", []) if v is not None]
        tmax_vals = [float(v) for v in daily.get("temperature_2m_max", []) if v is not None]
        sm_surface = [float(v) for v in hourly.get("soil_moisture_0_to_1cm", [])[:24] if v is not None]

        et0_7d_mm = round(sum(et0_vals), 2)
        precip_7d_mm = round(sum(precip_vals), 2)
        water_deficit_mm = round(max(0.0, et0_7d_mm - precip_7d_mm), 2)
        irrigation_need_m3_ha = round(water_deficit_mm * 10.0, 1)
        min_temp_c = round(min(tmin_vals), 1) if tmin_vals else None
        max_temp_c = round(max(tmax_vals), 1) if tmax_vals else None
        soil_moisture_mean = round(float(np.mean(sm_surface)), 3) if sm_surface else None

        frost_alert = bool(min_temp_c is not None and min_temp_c <= 0.0)
        if water_deficit_mm >= 25.0:
            drought_risk = "HIGH"
        elif water_deficit_mm >= 10.0:
            drought_risk = "MODERATE"
        else:
            drought_risk = "LOW"

        return {
            "source": "Open-Meteo Agro-Weather & FAO-56 ET0 (Earth2Studio-compatible)",
            "lat": lat,
            "lon": lon,
            "et0_7d_mm": et0_7d_mm,
            "precipitation_7d_mm": precip_7d_mm,
            "water_deficit_7d_mm": water_deficit_mm,
            "recommended_irrigation_m3_ha": irrigation_need_m3_ha,
            "temp_min_7d_c": min_temp_c,
            "temp_max_7d_c": max_temp_c,
            "soil_moisture_0_1cm": soil_moisture_mean,
            "frost_alert": frost_alert,
            "drought_risk": drought_risk,
        }
    except Exception as exc:
        return {
            "source": "Open-Meteo (fallback)",
            "error": str(exc),
            "drought_risk": "UNKNOWN",
            "frost_alert": False,
        }
