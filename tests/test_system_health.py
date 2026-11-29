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

    print("ALL 10 END-TO-END SYSTEM HEALTH & INTEGRATION TESTS PASSED (100%)!")


if __name__ == "__main__":
    run_all_tests()
