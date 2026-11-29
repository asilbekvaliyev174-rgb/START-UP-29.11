"""Seed realistic Fergana Valley (Oltiariq & Quva) demo data into DuckDB for Live Staging."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
for rel in ("services/ai-core", "services/uzbekistan-govtech", "services/enterprise"):
    p = str(ROOT / rel)
    if p not in sys.path:
        sys.path.insert(0, p)

from geo_engine import DigitalTwinStore, evaluate_geo_financial_twin
from rbac_billing_security import EnterpriseAuditTrail
from uzbek_voice_assistant import UzbekistanGovTechLedger, parse_uzbek_voice_message

DEMO_FARMS = [
    ("UZ-OLTIARIQ-04", "Oltiariq tumani (Farg'ona)", "Rizamat Uzumzor & Bog'", 50.0, 0.56, 0.08, 1150.0, 14.0),
    ("UZ-QUVA-09", "Quva tumani (Farg'ona)", "Kuzgi Bug'doy (Grom)", 85.0, 0.44, -0.06, 340.0, 5.6),
    ("UZ-FARGONA-12", "Farg'ona tumani", "Paxta (Tomchilatib)", 120.0, 0.37, -0.14, 920.0, 4.1),
]


def seed_all() -> dict:
    store = DigitalTwinStore()
    ledger = UzbekistanGovTechLedger()
    audit = EnterpriseAuditTrail()

    for pid, region, crop, area, ndvi, ndwi, price, yld in DEMO_FARMS:
        snap = evaluate_geo_financial_twin(
            parcel_id=pid,
            region=region,
            crop_type=crop,
            area_ha=area,
            ndvi_mean=ndvi,
            ndwi_mean=ndwi,
            market_price_usd_t=price,
            baseline_yield_t_ha=yld,
        )
        store.save_snapshot(snap)

    parse_uzbek_voice_message(
        transcript_uz="Bugun 4-konturga 2 tonna go'ng soldik, traktorchi Olim akaga 500 ming berdik",
        district="Oltiariq tumani",
        farm_name="Oltiariq Zamin Bog'lari FX",
        ledger=ledger,
    )
    parse_uzbek_voice_message(
        transcript_uz="Bugun 5-konturga 300 kg selitra sepildi, 1.5 mln so'm ketdi",
        district="Quva tumani",
        farm_name="Quva Baraka Agro-Klaster",
        ledger=ledger,
    )
    audit.record(
        tenant_id="MINISTRY-UZ",
        actor_id="staging_seed",
        role="SuperAdmin",
        action="SEED_STAGING_DATA",
        resource="fergana_valley_pilot",
    )
    return {
        "status": "STAGING_SEEDED",
        "farms_seeded": len(DEMO_FARMS),
        "govtech_summary": store.get_govtech_summary(),
    }


if __name__ == "__main__":
    print(json.dumps(seed_all(), indent=2, ensure_ascii=False))
