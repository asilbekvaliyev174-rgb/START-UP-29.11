"""Geo-Financial Digital Twin Engine.

Combines satellite spectral math (NDVI/NDWI), Shapely parcel geometry validation,
unit-economics ROI calculations, and local DuckDB persistence.
"""

from __future__ import annotations

import os
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import duckdb
import numpy as np
from shapely.geometry import Polygon, shape


@dataclass
class GeoFinancialTwinSnapshot:
    parcel_id: str
    region: str
    crop_type: str
    area_ha: float
    ndvi_mean: float
    ndwi_mean: float
    stress_level: str
    estimated_yield_t_ha: float
    yield_at_risk_t: float
    intervention_cost_usd: float
    expected_revenue_saved_usd: float
    net_financial_gain_usd: float
    agro_credit_score: int
    export_readiness: str
    timestamp_utc: str

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def compute_ndvi(nir: np.ndarray, red: np.ndarray) -> float:
    """Compute mean Normalized Difference Vegetation Index from NIR & Red bands."""
    denom = nir.astype(float) + red.astype(float)
    ndvi = np.where(denom == 0, 0.0, (nir - red) / denom)
    return round(float(np.clip(np.mean(ndvi), -1.0, 1.0)), 4)


def compute_ndwi(green: np.ndarray, nir: np.ndarray) -> float:
    """Compute mean Normalized Difference Water Index from Green & NIR bands."""
    denom = green.astype(float) + nir.astype(float)
    ndwi = np.where(denom == 0, 0.0, (green - nir) / denom)
    return round(float(np.clip(np.mean(ndwi), -1.0, 1.0)), 4)


def polygon_area_hectares(geojson_polygon: dict[str, Any] | None, fallback_ha: float = 25.0) -> float:
    """Approximate parcel area in hectares from WGS84 GeoJSON polygon using Shapely."""
    if not geojson_polygon:
        return round(float(fallback_ha), 2)
    geom = shape(geojson_polygon)
    if not isinstance(geom, Polygon) or geom.is_empty:
        return round(float(fallback_ha), 2)
    # Approximate degree^2 to m^2 at ~41 deg N (Uzbekistan / Central Asia belt)
    lat_deg = geom.centroid.y
    m_per_deg_lat = 111_132.0
    m_per_deg_lon = 111_320.0 * float(np.cos(np.radians(lat_deg)))
    area_m2 = geom.area * m_per_deg_lat * m_per_deg_lon
    return round(max(area_m2 / 10_000.0, 0.01), 2)


def evaluate_geo_financial_twin(
    *,
    parcel_id: str,
    region: str,
    crop_type: str,
    area_ha: float,
    ndvi_mean: float,
    ndwi_mean: float,
    market_price_usd_t: float = 340.0,
    baseline_yield_t_ha: float = 5.2,
    geojson: dict[str, Any] | None = None,
) -> GeoFinancialTwinSnapshot:
    """Link satellite NDVI/NDWI directly to farm unit economics & credit score."""
    resolved_area = polygon_area_hectares(geojson, fallback_ha=area_ha) if geojson else round(area_ha, 2)

    if ndvi_mean < 0.30 or ndwi_mean < -0.15:
        stress_level = "CRITICAL_STRESS"
        risk_factor = 0.28
        intervention_cost_per_ha = 65.0
        recovery_efficiency = 0.72
    elif ndvi_mean < 0.50 or ndwi_mean < 0.05:
        stress_level = "MODERATE_STRESS"
        risk_factor = 0.14
        intervention_cost_per_ha = 38.0
        recovery_efficiency = 0.80
    else:
        stress_level = "HEALTHY"
        risk_factor = 0.03
        intervention_cost_per_ha = 12.0
        recovery_efficiency = 0.85

    estimated_yield_t_ha = round(baseline_yield_t_ha * (1.0 - risk_factor * 0.5), 2)
    yield_at_risk_t = round(resolved_area * baseline_yield_t_ha * risk_factor, 2)
    intervention_cost_usd = round(resolved_area * intervention_cost_per_ha, 2)
    expected_revenue_saved_usd = round(
        yield_at_risk_t * recovery_efficiency * market_price_usd_t, 2
    )
    net_financial_gain_usd = round(expected_revenue_saved_usd - intervention_cost_usd, 2)

    # Geo-backed Agro-Credit Score (300 - 950)
    health_component = int(np.clip((ndvi_mean + 0.2) * 500, 100, 500))
    water_component = int(np.clip((ndwi_mean + 0.4) * 350, 80, 250))
    scale_component = int(np.clip(np.log1p(resolved_area) * 45, 50, 200))
    agro_credit_score = int(np.clip(health_component + water_component + scale_component, 300, 950))

    export_readiness = (
        "GLOBALGAP_ELIGIBLE"
        if stress_level == "HEALTHY"
        else "ACTION_REQUIRED_BEFORE_EXPORT"
    )

    return GeoFinancialTwinSnapshot(
        parcel_id=parcel_id,
        region=region,
        crop_type=crop_type,
        area_ha=resolved_area,
        ndvi_mean=round(ndvi_mean, 4),
        ndwi_mean=round(ndwi_mean, 4),
        stress_level=stress_level,
        estimated_yield_t_ha=estimated_yield_t_ha,
        yield_at_risk_t=yield_at_risk_t,
        intervention_cost_usd=intervention_cost_usd,
        expected_revenue_saved_usd=expected_revenue_saved_usd,
        net_financial_gain_usd=net_financial_gain_usd,
        agro_credit_score=agro_credit_score,
        export_readiness=export_readiness,
        timestamp_utc=datetime.now(timezone.utc).isoformat(),
    )


class DigitalTwinStore:
    """Offline-capable DuckDB ledger storing Geo-Financial Twin snapshots."""

    def __init__(self, db_path: str | None = None) -> None:
        raw_path = db_path or os.getenv("DUCKDB_PATH", "./data/agro_os_twin.duckdb")
        self.db_path = Path(raw_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_schema()

    def _init_schema(self) -> None:
        with duckdb.connect(str(self.db_path)) as con:
            con.execute(
                """
                CREATE TABLE IF NOT EXISTS twin_snapshots (
                    parcel_id VARCHAR,
                    region VARCHAR,
                    crop_type VARCHAR,
                    area_ha DOUBLE,
                    ndvi_mean DOUBLE,
                    ndwi_mean DOUBLE,
                    stress_level VARCHAR,
                    estimated_yield_t_ha DOUBLE,
                    yield_at_risk_t DOUBLE,
                    intervention_cost_usd DOUBLE,
                    expected_revenue_saved_usd DOUBLE,
                    net_financial_gain_usd DOUBLE,
                    agro_credit_score INTEGER,
                    export_readiness VARCHAR,
                    timestamp_utc VARCHAR
                )
                """
            )

    def save_snapshot(self, snap: GeoFinancialTwinSnapshot) -> None:
        with duckdb.connect(str(self.db_path)) as con:
            con.execute(
                """
                INSERT INTO twin_snapshots VALUES (
                    ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
                )
                """,
                [
                    snap.parcel_id,
                    snap.region,
                    snap.crop_type,
                    snap.area_ha,
                    snap.ndvi_mean,
                    snap.ndwi_mean,
                    snap.stress_level,
                    snap.estimated_yield_t_ha,
                    snap.yield_at_risk_t,
                    snap.intervention_cost_usd,
                    snap.expected_revenue_saved_usd,
                    snap.net_financial_gain_usd,
                    snap.agro_credit_score,
                    snap.export_readiness,
                    snap.timestamp_utc,
                ],
            )

    def get_govtech_summary(self) -> dict[str, Any]:
        with duckdb.connect(str(self.db_path)) as con:
            row = con.execute(
                """
                SELECT
                    COUNT(*) AS total_analyses,
                    COALESCE(SUM(area_ha), 0) AS total_area_ha,
                    COALESCE(AVG(ndvi_mean), 0) AS avg_ndvi,
                    COALESCE(SUM(net_financial_gain_usd), 0) AS total_net_gain_usd,
                    COALESCE(AVG(agro_credit_score), 0) AS avg_credit_score
                FROM twin_snapshots
                """
            ).fetchone()
        return {
            "total_analyses": int(row[0]),
            "total_area_ha": round(float(row[1]), 2),
            "avg_ndvi": round(float(row[2]), 4),
            "total_net_gain_usd": round(float(row[3]), 2),
            "avg_credit_score": int(round(float(row[4]))),
        }
