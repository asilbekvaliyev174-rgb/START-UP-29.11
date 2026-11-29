"""End-to-End (E2E) Health Check & Integration Test Suite for AGRO-OS GLOBAL.

Verifies:
  1. API Gateway health & WebSocket /ws/telemetry
  2. Strict Pydantic v2 validation error handling (422 structured error, no crash)
  3. TTL Cache MISS -> HIT performance acceleration
  4. Non-blocking Async Background Job Queue (/api/v1/jobs/council -> COMPLETED)
  5. All 5 DeepTech Engines, 4 Uzbekistan GovTech Engines, 3 Global Agro-Verticals,
     5 Named Autonomous Agents, and Desktop Offline Sidecar modules.
"""

from __future__ import annotations

import sys
import tempfile
from pathlib import Path

from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parents[1]
for rel in ("services/api-gateway", "services/ai-core", "apps/desktop/python_worker"):
    p = str(ROOT / rel)
    if p not in sys.path:
        sys.path.insert(0, p)

from drone_geotiff_processor import create_sample_drone_geotiff, process_drone_geotiff_to_ndvi  # noqa: E402
from erp_1c_didox_bridge import parse_didox_1c_xml  # noqa: E402
from gateway import gateway_app  # noqa: E402

client = TestClient(gateway_app)


def run_all_tests() -> None:
    # 1. Gateway Health
    r = client.get("/health")
    assert r.status_code == 200 and r.json()["ok"] is True, f"Health failed: {r.text}"

    # 2. Strict Pydantic v2 Validation (bad area_ha <= 0 must return structured 422)
    r_bad = client.post("/api/v1/deeptech/full-council", json={"area_ha": -10, "unknown_field": 1})
    assert r_bad.status_code == 422, f"Expected 422, got {r_bad.status_code}"
    assert r_bad.json()["code"] == "VALIDATION_ERROR"

    # 3. Subsidy Autopilot Cache MISS -> HIT
    sub_payload = {
        "farm_name": "Oltiariq Zamin FX",
        "inn": "309845112",
        "district": "Oltiariq tumani",
        "parcel_id": "UZ-OLTIARIQ-TEST",
        "area_ha": 50.0,
        "crop_type": "Uzumzor",
        "ndvi_live": 0.41,
        "ndwi_live": -0.12,
        "salinity_ec_dsm": 4.1,
    }
    r1 = client.post("/api/v1/uz/subsidy-autopilot", json=sub_payload)
    assert r1.status_code == 200 and r1.headers.get("X-AgroOS-Cache") == "MISS"
    r2 = client.post("/api/v1/uz/subsidy-autopilot", json=sub_payload)
    assert r2.status_code == 200 and r2.headers.get("X-AgroOS-Cache") == "HIT"
    assert r2.json()["cached"] is True

    # 4. Async Background Job Queue
    job_req = {
        "parcel_id": "UZ-JOB-TEST",
        "region": "Fergana",
        "lat": 40.3864,
        "lon": 71.7864,
        "crop_type": "Winter Wheat",
        "area_ha": 40.0,
        "mode": "farmer",
        "use_llm": False,
    }
    r_job = client.post("/api/v1/jobs/council", json=job_req)
    assert r_job.status_code == 200 and r_job.json()["code"] == "JOB_QUEUED"
    job_id = r_job.json()["data"]["job_id"]
    r_status = client.get(f"/api/v1/jobs/{job_id}")
    assert r_status.status_code == 200 and r_status.json()["data"]["status"] == "COMPLETED"

    # 5. Uzbek Voice Assistant -> District Dashboard
    r_v = client.post(
        "/api/v1/uz/voice-assistant",
        json={
            "transcript_uz": "Bugun 3-konturga 200 kg selitra sepildi, 800 ming so'm ketdi",
            "district": "Quva tumani",
            "farm_name": "Quva Baraka FX",
        },
    )
    assert r_v.status_code == 200 and r_v.json()["data"]["contour"] == "3-kontur"
    r_d = client.get("/api/v1/uz/district-dashboard/Quva%20tumani")
    assert r_d.status_code == 200 and r_d.json()["data"]["district_telemetry"]["formalized_1c_entries"] >= 1

    # 6. SIU Water Quota + Cooperative Group-Buy + Cluster Export
    r_w = client.post(
        "/api/v1/uz/water-quota",
        json={
            "district": "Quva tumani",
            "siu_name": "Quva SIU #1",
            "canal_available_m3": 80000,
            "farms": [{"farm_id": "F1", "farm_name": "Quva Baraka FX", "area_ha": 30, "crop_type": "Paxta", "ndwi_live": -0.15}],
        },
    )
    assert r_w.status_code == 200 and r_w.json()["data"]["farms_scheduled"] == 1

    r_gb = client.post(
        "/api/v1/uz/cooperative/group-buy",
        json={
            "district": "Quva tumani",
            "product_name": "Selitra",
            "retail_price_uzs_per_ton": 4200000,
            "farmer_orders": [{"farm_name": "F1", "tons": 25}, {"farm_name": "F2", "tons": 20}],
        },
    )
    assert r_gb.status_code == 200 and r_gb.json()["data"]["wholesale_discount_pct"] == 15.0

    # 7. Global Verticals (Livestock, Greenhouse/Orchard, Carbon/QR)
    assert client.post("/api/v1/verticals/livestock/ration", json={}).status_code == 200
    assert client.post("/api/v1/verticals/greenhouse-orchard/climate", json={}).status_code == 200
    assert client.post("/api/v1/verticals/carbon-traceability/passport", json={}).status_code == 200

    # 8. 5 Named Autonomous Agents Council
    r_5 = client.post("/api/v1/agents/run-5-council", json={"use_llm": False})
    assert r_5.status_code == 200 and r_5.json()["data"]["Agent_Global_Exporter"]["export_clearance"] == "CLEARED_FOR_EU_GCC_FOB"

    # 9. WebSocket /ws/telemetry pulse
    with client.websocket_connect("/ws/telemetry") as ws:
        pulse = ws.receive_json()
        assert pulse["event"] == "TELEMETRY_PULSE"

    # 10. Desktop Sidecar Offline Drone GeoTIFF + Didox 1C XML
    with tempfile.TemporaryDirectory() as tmp:
        raw = create_sample_drone_geotiff(Path(tmp) / "test.tif", 64, 64)
        out = process_drone_geotiff_to_ndvi(raw, Path(tmp) / "ndvi.tif")
        assert out["status"] == "PROCESSED_LOCALLY_OFFLINE"
    xml_audit = parse_didox_1c_xml(
        "<DidoxInvoice><InvoiceNumber>T-1</InvoiceNumber><Items><Item><Name>Urug</Name><Quantity>2</Quantity><UnitPriceUZS>1000000</UnitPriceUZS><VatRatePct>12</VatRatePct></Item></Items></DidoxInvoice>"
    )
    assert xml_audit["soliq_vat_audit_status"] == "AUDIT_PASSED"

    # 11. Climate FieldView / John Deere VRA ISOXML & Side-by-Side Comparison
    r_vra = client.post("/api/v1/enterprise/vra-isoxml", json={"parcel_id": "UZ-OLTIARIQ-04", "area_ha": 50})
    assert r_vra.status_code == 200 and "ISO11783_TaskFile" in r_vra.json()["data"]["isoxml_taskdata"]
    r_cmp = client.post("/api/v1/enterprise/compare-fields", json={})
    assert r_cmp.status_code == 200 and r_cmp.json()["data"]["deltas"]["profit_delta_usd_ha"] > 0

    # 12. Palantir Anomaly Radar (Phantom Crop Fraud Detection) & Executive Briefing
    r_rad = client.post(
        "/api/v1/enterprise/anomaly-radar",
        json={
            "tenant_id": "MINISTRY-UZ",
            "records": [
                {"parcel_id": "UZ-FAKE-01", "declared_crop": "Paxta", "declared_area_ha": 80, "satellite_ndvi": 0.09, "subsidy_claimed_uzs": 640_000_000, "water_drawn_m3": 95000, "water_quota_m3": 70000},
                {"parcel_id": "UZ-CLEAN-02", "declared_crop": "G'alla", "declared_area_ha": 50, "satellite_ndvi": 0.62, "subsidy_claimed_uzs": 400_000_000, "water_drawn_m3": 50000, "water_quota_m3": 55000},
            ],
        },
    )
    assert r_rad.status_code == 200 and r_rad.json()["data"]["anomalies_detected"] == 1
    assert r_rad.json()["data"]["subsidy_fraud_prevented_uzs"] == 640_000_000.0
    r_br = client.post("/api/v1/enterprise/executive-briefing", json={"organization": "Qishloq Xo'jaligi Vazirligi"})
    assert r_br.status_code == 200 and "EXECUTIVE BRIEFING" in r_br.json()["data"]["briefing_markdown"]

    # 13. Enterprise JWT Auth, RBAC & Immutable Audit Trail
    r_jwt = client.post("/api/v1/enterprise/auth/token", json={"user_id": "minister_01", "tenant_id": "MINISTRY-UZ", "role": "Ministry"})
    assert r_jwt.status_code == 200 and r_jwt.json()["data"]["claims"]["role"] == "Ministry"
    r_aud = client.get("/api/v1/enterprise/audit-log/MINISTRY-UZ")
    assert r_aud.status_code == 200 and len(r_aud.json()["data"]) >= 1

    # 14. Global & Uzbekistan Billing Engine (Payme + Stripe)
    r_payme = client.post("/api/v1/enterprise/billing/checkout", json={"plan_name": "Pro Farm", "provider": "payme"})
    assert r_payme.status_code == 200 and r_payme.json()["data"]["currency"] == "UZS"
    r_stripe = client.post("/api/v1/enterprise/billing/checkout", json={"plan_name": "Enterprise Cluster", "provider": "stripe", "billing_cycle": "annual"})
    assert r_stripe.status_code == 200 and r_stripe.json()["data"]["amount_usd"] == 8900.0

    print("ALL 14 END-TO-END PRODUCTION & ENTERPRISE TESTS PASSED (100%)!")


if __name__ == "__main__":
    run_all_tests()
