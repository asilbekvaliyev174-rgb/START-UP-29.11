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


def analyze_parcel_multispectral(
    polygon: list[list[float]],
    *,
    crop_type: str = "cotton",
    base_n_rate_kg_ha: float = 200.0,
    zone_count: int = 5,
    max_cloud_cover: int = 35,
) -> dict[str, Any]:
    """Compute exact WGS84 geodesic area, 5 Sentinel-2 L2A spectral indices, and VRA zones."""
    from pyproj import Geod

    if len(polygon) < 3:
        raise ValueError("Polygon must contain at least 3 [lon, lat] vertices.")

    ring = polygon if polygon[0] == polygon[-1] else [*polygon, polygon[0]]
    lons = [float(p[0]) for p in ring]
    lats = [float(p[1]) for p in ring]
    geod = Geod(ellps="WGS84")
    area_sq_m, perimeter_m = geod.polygon_area_perimeter(lons[:-1], lats[:-1])
    area_ha = round(abs(area_sq_m) / 10000.0, 2)
    perimeter_m = round(abs(perimeter_m), 1)
    c_lon = round(sum(lons[:-1]) / len(lons[:-1]), 5)
    c_lat = round(sum(lats[:-1]) / len(lats[:-1]), 5)

    end_dt = datetime.now(timezone.utc)
    start_dt = end_dt - timedelta(days=90)
    bbox = [min(lons), min(lats), max(lons), max(lats)]

    indices: dict[str, float | None] = {"ndvi": None, "ndwi": None, "ndre": None, "savi": None, "evi": None}
    scene_meta: dict[str, Any] = {"scene_found": False}

    try:
        catalog = Client.open(STAC_URL)
        items = list(
            catalog.search(
                collections=["sentinel-2-l2a"],
                bbox=bbox,
                datetime=f"{start_dt.strftime('%Y-%m-%d')}/{end_dt.strftime('%Y-%m-%d')}",
                query={"eo:cloud_cover": {"lt": max_cloud_cover}},
                max_items=8,
            ).items()
        )
        if items:
            items.sort(
                key=lambda it: (
                    float(it.properties.get("eo:cloud_cover", 100.0)),
                    -(it.datetime.timestamp() if it.datetime else 0.0),
                )
            )
            best = items[0]
            assets = best.assets
            scene_meta = {
                "scene_found": True,
                "scene_id": best.id,
                "acquired_utc": best.datetime.isoformat() if best.datetime else None,
                "cloud_cover_pct": round(float(best.properties.get("eo:cloud_cover", 0.0)), 2),
                "platform": best.properties.get("platform"),
            }
            red = _sample_cog_window(assets["red"].href, c_lat, c_lon) if "red" in assets else None
            nir = _sample_cog_window(assets["nir"].href, c_lat, c_lon) if "nir" in assets else None
            blue = _sample_cog_window(assets["blue"].href, c_lat, c_lon) if "blue" in assets else None
            rededge = _sample_cog_window(assets["rededge1"].href, c_lat, c_lon) if "rededge1" in assets else None
            swir16 = _sample_cog_window(assets["swir16"].href, c_lat, c_lon) if "swir16" in assets else None

            if red is not None and nir is not None:
                ndvi_m = np.where((nir + red) == 0, 0.0, (nir - red) / (nir + red))
                savi_m = np.where((nir + red + 0.5) == 0, 0.0, ((nir - red) * 1.5) / (nir + red + 0.5))
                indices["ndvi"] = round(float(np.clip(np.nanmean(ndvi_m), -1.0, 1.0)), 4)
                indices["savi"] = round(float(np.clip(np.nanmean(savi_m), -1.0, 1.0)), 4)
                if blue is not None:
                    evi_den = nir + 6.0 * red - 7.5 * blue + 1.0
                    evi_m = np.where(np.abs(evi_den) < 1e-6, 0.0, 2.5 * (nir - red) / evi_den)
                    indices["evi"] = round(float(np.clip(np.nanmean(evi_m), -1.0, 1.0)), 4)
            if nir is not None and swir16 is not None:
                ndwi_m = np.where((nir + swir16) == 0, 0.0, (nir - swir16) / (nir + swir16))
                indices["ndwi"] = round(float(np.clip(np.nanmean(ndwi_m), -1.0, 1.0)), 4)
            if nir is not None and rededge is not None:
                ndre_m = np.where((nir + rededge) == 0, 0.0, (nir - rededge) / (nir + rededge))
                indices["ndre"] = round(float(np.clip(np.nanmean(ndre_m), -1.0, 1.0)), 4)
    except Exception as exc:
        scene_meta["error"] = str(exc)

    z_count = 3 if int(zone_count) <= 3 else 5
    multipliers = [1.25, 1.0, 0.72] if z_count == 3 else [1.25, 1.12, 1.0, 0.86, 0.72]
    weights = [0.15, 0.50, 0.35] if z_count == 3 else [0.12, 0.18, 0.30, 0.24, 0.16]
    zones = []
    for idx, (mult, w) in enumerate(zip(multipliers, weights), start=1):
        z_area = round(area_ha * w, 2)
        rate = round(base_n_rate_kg_ha * mult, 1)
        zones.append({"zone": idx, "area_ha": z_area, "vra_rate_kg_ha": rate, "total_kg": round(z_area * rate, 1)})

    return {
        "crop_type": crop_type,
        "geodesic": {"area_ha": area_ha, "perimeter_m": perimeter_m, "centroid": {"lat": c_lat, "lon": c_lon}},
        "scene": scene_meta,
        "indices": indices,
        "vra_zones": zones,
    }

