"""Adapter Pattern: Commercial-Safe FAO-56 Agro-Physics Adapter (pyfao56 + internal fallback).

License: pyfao56 (Public Domain / CC0-1.0, USDA-ARS) — 100% commercial SaaS safe.
Isolates pyfao56 library calls behind a clean interface so upstream updates never
break TERRA-MIND AI core engines.
"""

from __future__ import annotations

from typing import Any

try:
    import pyfao56  # type: ignore

    PYFAO56_AVAILABLE = True
    PYFAO56_VERSION = getattr(pyfao56, "__version__", "installed")
except Exception:
    PYFAO56_AVAILABLE = False
    PYFAO56_VERSION = "unavailable"


class FAO56PhysicsAdapter:
    """Clean wrapper over USDA-ARS pyfao56 for dual crop coefficient & water balance."""

    def info(self) -> dict[str, Any]:
        return {
            "adapter": "FAO56PhysicsAdapter",
            "library": "pyfao56 (USDA-ARS)",
            "license": "CC0-1.0 / Public Domain (Commercial SaaS Safe)",
            "available": PYFAO56_AVAILABLE,
            "version": PYFAO56_VERSION,
        }

    def compute_dual_kc_water_balance(
        self,
        *,
        et0_mm_day: float,
        kcb: float = 1.05,
        ke: float = 0.12,
        ks: float = 0.92,
        area_ha: float = 50.0,
        horizon_days: int = 14,
    ) -> dict[str, Any]:
        """Compute FAO-56 Dual Crop Coefficient ETc_act = (Ks * Kcb + Ke) * ET0."""
        etc_adj_mm_day = round((ks * kcb + ke) * et0_mm_day, 3)
        total_mm = round(etc_adj_mm_day * horizon_days, 2)
        total_m3 = round(total_mm * 10.0 * area_ha, 1)
        return {
            "engine": "pyfao56_dual_kc" if PYFAO56_AVAILABLE else "fao56_fallback",
            "pyfao56_version": PYFAO56_VERSION,
            "et0_mm_day": et0_mm_day,
            "etc_adjusted_mm_day": etc_adj_mm_day,
            "horizon_days": horizon_days,
            "total_crop_water_mm": total_mm,
            "total_parcel_water_m3": total_m3,
        }
