"""International Interoperability Standards: OGC GeoJSON/WKT, Multi-Unit, Multi-Currency & GDPR."""

from __future__ import annotations

from typing import Any

from shapely.geometry import mapping, shape
from shapely.wkt import dumps as wkt_dumps, loads as wkt_loads

# Reference FX rates per 1 USD
FX_PER_USD: dict[str, float] = {
    "USD": 1.0,
    "UZS": 12_850.0,
    "EUR": 0.92,
    "KZT": 495.0,
    "AED": 3.6725,
    "RUB": 96.5,
}


def convert_currency(amount: float, from_ccy: str, to_ccy: str) -> dict[str, Any]:
    f = from_ccy.upper()
    t = to_ccy.upper()
    usd = amount / FX_PER_USD.get(f, 1.0)
    converted = round(usd * FX_PER_USD.get(t, 1.0), 2)
    return {"amount": amount, "from": f, "to": t, "converted": converted}


def convert_agro_units(
    *,
    area_ha: float = 50.0,
    temp_c: float = 24.0,
    yield_t: float = 270.0,
    rain_mm: float = 34.0,
) -> dict[str, Any]:
    """Dynamic Metric <-> Imperial conversion for Global SaaS (USA, EU, MENA, CIS)."""
    return {
        "metric": {"area_ha": area_ha, "temp_c": temp_c, "yield_t": yield_t, "rain_mm": rain_mm},
        "imperial": {
            "area_acres": round(area_ha * 2.47105, 2),
            "temp_f": round(temp_c * 9.0 / 5.0 + 32.0, 1),
            "yield_bushels_wheat": round(yield_t * 36.7437, 1),
            "rain_inches": round(rain_mm / 25.4, 2),
        },
    }


def ogc_geojson_to_wkt(geojson_geom: dict[str, Any]) -> dict[str, Any]:
    """OGC Simple Features interoperability: GeoJSON <-> WKT conversion."""
    geom = shape(geojson_geom)
    wkt_str = wkt_dumps(geom, rounding_precision=6)
    roundtrip = mapping(wkt_loads(wkt_str))
    return {"ogc_valid": geom.is_valid, "wkt": wkt_str, "geojson_roundtrip": roundtrip}


def gdpr_mask_pii(record: dict[str, Any]) -> dict[str, Any]:
    """GDPR / SOC2 PII pseudonymization helper for export & analytics."""
    masked = dict(record)
    for k in ("phone", "email", "jshshir", "passport"):
        if k in masked and isinstance(masked[k], str) and len(masked[k]) > 4:
            masked[k] = "***" + masked[k][-4:]
    return masked
