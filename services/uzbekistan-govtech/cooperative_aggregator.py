"""National Edge 3: Kichik Fermerlar Kooperatsiyasi — B2B Agro-Birja.

1. Group-Buy Aggregator: Pools small fertilizer/seed orders from 5-20 ha farmers
   for factory-direct wholesale discounts (12%-22% savings).
2. Cluster Export Aggregator: Pools verified smallholder harvests into 20t+
   direct export lots (EU, UAE, Russia, Kazakhstan) eliminating middlemen.
"""

from __future__ import annotations

from typing import Any

USD_TO_UZS = 12_850.0


def aggregate_group_buy_order(
    *,
    district: str,
    product_name: str,
    retail_price_uzs_per_ton: float,
    farmer_orders: list[dict[str, Any]],
) -> dict[str, Any]:
    """Pool small farmer input orders for factory-direct wholesale pricing."""
    total_tons = round(sum(float(o.get("tons", 0.0)) for o in farmer_orders), 2)
    # Tiered factory wholesale discount
    if total_tons >= 100.0:
        discount_pct = 20.0
    elif total_tons >= 40.0:
        discount_pct = 15.0
    elif total_tons >= 15.0:
        discount_pct = 10.0
    else:
        discount_pct = 5.0

    wholesale_price = round(retail_price_uzs_per_ton * (1.0 - discount_pct / 100.0), 0)
    total_retail_uzs = round(total_tons * retail_price_uzs_per_ton, 0)
    total_wholesale_uzs = round(total_tons * wholesale_price, 0)
    total_saved_uzs = round(total_retail_uzs - total_wholesale_uzs, 0)

    breakdown = []
    for o in farmer_orders:
        t = float(o.get("tons", 0.0))
        saved = round(t * (retail_price_uzs_per_ton - wholesale_price), 0)
        breakdown.append(
            {
                "farm_name": o.get("farm_name", "Fermer"),
                "tons": t,
                "savings_uzs": saved,
                "savings_usd": round(saved / USD_TO_UZS, 2),
            }
        )

    return {
        "district": district,
        "product_name": product_name,
        "participating_farmers": len(farmer_orders),
        "pooled_volume_tons": total_tons,
        "wholesale_discount_pct": discount_pct,
        "retail_price_uzs_t": retail_price_uzs_per_ton,
        "factory_wholesale_uzs_t": wholesale_price,
        "total_savings_uzs": total_saved_uzs,
        "total_savings_usd": round(total_saved_uzs / USD_TO_UZS, 2),
        "farmer_breakdown": breakdown,
    }


def aggregate_cluster_export_lot(
    *,
    district: str,
    crop_type: str,
    target_market: str = "EU / UAE",
    domestic_price_usd_t: float = 650.0,
    export_fob_price_usd_t: float = 1_050.0,
    cold_chain_logistics_usd_t: float = 110.0,
    farmer_lots: list[dict[str, Any]],
) -> dict[str, Any]:
    """Combine smallholder harvests into a unified export-ready container lot."""
    eligible_lots = [l for l in farmer_lots if l.get("eu_mrl_verified", True)]
    total_tons = round(sum(float(l.get("tons", 0.0)) for l in eligible_lots), 2)
    export_netback_usd_t = round(export_fob_price_usd_t - cold_chain_logistics_usd_t, 2)
    extra_margin_usd_t = round(export_netback_usd_t - domestic_price_usd_t, 2)
    total_extra_profit_usd = round(total_tons * max(0.0, extra_margin_usd_t), 2)

    return {
        "district": district,
        "crop_type": crop_type,
        "target_market": target_market,
        "participating_farmers": len(eligible_lots),
        "pooled_export_tons": total_tons,
        "container_ready": total_tons >= 18.0,
        "domestic_price_usd_t": domestic_price_usd_t,
        "export_netback_usd_t": export_netback_usd_t,
        "extra_farmer_margin_usd_t": extra_margin_usd_t,
        "total_extra_export_income_usd": total_extra_profit_usd,
        "total_extra_export_income_uzs": round(total_extra_profit_usd * USD_TO_UZS, 0),
        "certifications_attached": [
            "GeoJSON Satellite Traceability Passport",
            "GlobalG.A.P. / EU Reg. 396/2005 MRL Symbolic Check",
            "Phytosanitary Lot Manifest",
        ],
    }
