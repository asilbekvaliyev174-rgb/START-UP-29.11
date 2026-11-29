"""Local Drone GeoTIFF -> NDVI Orthomosaic Processor (100% Offline).

Processes gigabyte-scale 4-band (R, G, B, NIR) drone GeoTIFF orthomosaics
directly on the farmer's PC in memory-safe tiled windows using rasterio + numpy,
generating a single-band Float32 NDVI GeoTIFF and stress-zone statistics without
uploading raw imagery to the cloud.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

import numpy as np
import rasterio
from rasterio.transform import from_origin


def process_drone_geotiff_to_ndvi(
    input_tif: str | Path,
    output_ndvi_tif: str | Path,
    *,
    red_band: int = 1,
    nir_band: int = 4,
) -> dict[str, Any]:
    """Stream-process a multispectral drone GeoTIFF into an NDVI GeoTIFF locally."""
    in_path = Path(input_tif)
    out_path = Path(output_ndvi_tif)
    out_path.parent.mkdir(parents=True, exist_ok=True)

    valid_pixels = 0
    ndvi_sum = 0.0
    critical_pixels = 0
    moderate_pixels = 0
    healthy_pixels = 0

    with rasterio.open(in_path) as src:
        profile = src.profile.copy()
        profile.update(driver="GTiff", count=1, dtype="float32", compress="lzw")

        with rasterio.open(out_path, "w", **profile) as dst:
            for _, window in src.block_windows(1):
                red = src.read(red_band, window=window).astype(np.float32)
                nir = src.read(nir_band, window=window).astype(np.float32)
                denom = nir + red
                ndvi = np.where(denom == 0, np.nan, (nir - red) / denom).astype(np.float32)
                ndvi = np.clip(ndvi, -1.0, 1.0)
                dst.write(ndvi, 1, window=window)

                mask = ~np.isnan(ndvi)
                vals = ndvi[mask]
                if vals.size:
                    valid_pixels += int(vals.size)
                    ndvi_sum += float(np.sum(vals))
                    critical_pixels += int(np.sum(vals < 0.30))
                    moderate_pixels += int(np.sum((vals >= 0.30) & (vals < 0.55)))
                    healthy_pixels += int(np.sum(vals >= 0.55))

    mean_ndvi = round(ndvi_sum / max(valid_pixels, 1), 4)
    return {
        "status": "PROCESSED_LOCALLY_OFFLINE",
        "input_tif": str(in_path),
        "output_ndvi_tif": str(out_path),
        "valid_pixels": valid_pixels,
        "mean_ndvi": mean_ndvi,
        "zone_distribution_pct": {
            "critical_stress_pct": round((critical_pixels / max(valid_pixels, 1)) * 100.0, 1),
            "moderate_stress_pct": round((moderate_pixels / max(valid_pixels, 1)) * 100.0, 1),
            "healthy_canopy_pct": round((healthy_pixels / max(valid_pixels, 1)) * 100.0, 1),
        },
        "cloud_bandwidth_saved_mb": round(in_path.stat().st_size / (1024 * 1024), 3),
    }


def create_sample_drone_geotiff(path: str | Path, width: int = 256, height: int = 256) -> Path:
    """Create a synthetic 4-band (R, G, B, NIR) drone orthomosaic GeoTIFF for offline testing."""
    out = Path(path)
    out.parent.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(42)

    red = rng.uniform(0.08, 0.24, (height, width)).astype(np.float32)
    green = rng.uniform(0.10, 0.26, (height, width)).astype(np.float32)
    blue = rng.uniform(0.05, 0.15, (height, width)).astype(np.float32)
    nir = rng.uniform(0.32, 0.62, (height, width)).astype(np.float32)
    # Inject a stressed dry patch in the upper-left corner
    nir[:80, :80] = 0.16
    red[:80, :80] = 0.22

    transform = from_origin(71.7864, 40.3864, 0.00001, 0.00001)
    with rasterio.open(
        out,
        "w",
        driver="GTiff",
        height=height,
        width=width,
        count=4,
        dtype="float32",
        crs="EPSG:4326",
        transform=transform,
    ) as dst:
        dst.write(red, 1)
        dst.write(green, 2)
        dst.write(blue, 3)
        dst.write(nir, 4)
    return out
