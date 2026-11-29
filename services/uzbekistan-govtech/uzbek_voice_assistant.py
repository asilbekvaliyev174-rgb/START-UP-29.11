"""National Edge 4: Ovozli O'zbekcha AI Agronom va Buxgalter (Zero-Barrier Farmer Assistant).

Parses natural Uzbek voice transcripts (including regional dialects like Fergana/
Oltiariq) into:
  a) 1C / DuckDB accounting journal entries (kirim-chiqim)
  b) Agro-technological field card log
  c) AI Agronomist diagnosis + photo request + MRL-safe treatment advice
  d) Real-time District & Ministry GovTech dashboard ledger update
"""

from __future__ import annotations

import os
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import duckdb

USD_TO_UZS = 12_850.0


class UzbekistanGovTechLedger:
    """DuckDB ledger syncing farmer voice logs directly to District/Ministry telemetry."""

    def __init__(self, db_path: str | None = None) -> None:
        raw = db_path or os.getenv("DUCKDB_PATH", "./data/agro_os_twin.duckdb")
        self.db_path = Path(raw)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_tables()

    def _init_tables(self) -> None:
        with duckdb.connect(str(self.db_path)) as con:
            con.execute(
                """
                CREATE TABLE IF NOT EXISTS uz_accounting_journal (
                    district VARCHAR,
                    farm_name VARCHAR,
                    contour VARCHAR,
                    category VARCHAR,
                    description VARCHAR,
                    amount_uzs DOUBLE,
                    recorded_at VARCHAR
                )
                """
            )
            con.execute(
                """
                CREATE TABLE IF NOT EXISTS uz_agrotech_card (
                    district VARCHAR,
                    farm_name VARCHAR,
                    contour VARCHAR,
                    operation VARCHAR,
                    quantity_text VARCHAR,
                    symptom_flag VARCHAR,
                    recorded_at VARCHAR
                )
                """
            )

    def record_voice_actions(
        self,
        *,
        district: str,
        farm_name: str,
        contour: str,
        expenses: list[dict[str, Any]],
        agro_ops: list[dict[str, Any]],
        symptom: str | None,
    ) -> None:
        ts = datetime.now(timezone.utc).isoformat()
        with duckdb.connect(str(self.db_path)) as con:
            for exp in expenses:
                con.execute(
                    "INSERT INTO uz_accounting_journal VALUES (?, ?, ?, ?, ?, ?, ?)",
                    [
                        district,
                        farm_name,
                        contour,
                        exp["category"],
                        exp["description"],
                        float(exp["amount_uzs"]),
                        ts,
                    ],
                )
            for op in agro_ops:
                con.execute(
                    "INSERT INTO uz_agrotech_card VALUES (?, ?, ?, ?, ?, ?, ?)",
                    [
                        district,
                        farm_name,
                        contour,
                        op["operation"],
                        op["quantity"],
                        symptom or "NONE",
                        ts,
                    ],
                )

    def get_district_dashboard(self, district: str) -> dict[str, Any]:
        with duckdb.connect(str(self.db_path)) as con:
            exp_row = con.execute(
                """
                SELECT COUNT(*), COALESCE(SUM(amount_uzs), 0)
                FROM uz_accounting_journal WHERE district = ?
                """,
                [district],
            ).fetchone()
            op_row = con.execute(
                """
                SELECT COUNT(*), SUM(CASE WHEN symptom_flag != 'NONE' THEN 1 ELSE 0 END)
                FROM uz_agrotech_card WHERE district = ?
                """,
                [district],
            ).fetchone()
        total_uzs = float(exp_row[1] or 0.0)
        return {
            "district": district,
            "formalized_1c_entries": int(exp_row[0] or 0),
            "formalized_expenses_uzs": round(total_uzs, 0),
            "formalized_expenses_usd": round(total_uzs / USD_TO_UZS, 2),
            "agrotech_operations_logged": int(op_row[0] or 0),
            "active_disease_alerts": int(op_row[1] or 0),
            "updated_at_utc": datetime.now(timezone.utc).isoformat(),
        }


def parse_uzbek_voice_message(
    *,
    transcript_uz: str,
    district: str = "Oltiariq tumani (Farg'ona)",
    farm_name: str = "Oltiariq Zamin Bog'lari FX",
    ledger: UzbekistanGovTechLedger | None = None,
) -> dict[str, Any]:
    """Extract 1C accounting, agrotech card entry, and disease triage from Uzbek speech."""
    text = transcript_uz.strip()
    lower = text.lower()

    # 1. Extract contour (e.g., "4-konturga", "2 kontur")
    contour_match = re.search(r"(\d+)\s*-?\s*kontur", lower)
    contour = f"{contour_match.group(1)}-kontur" if contour_match else "Asosiy kontur"

    # 2. Extract UZS amounts (e.g., "500 ming", "1.5 million", "2 mln", "350000 so'm")
    expenses: list[dict[str, Any]] = []
    for m in re.finditer(r"(\d+(?:[.,]\d+)?)\s*(ming|mln|million|so'm|som)", lower):
        val = float(m.group(1).replace(",", "."))
        unit = m.group(2)
        if unit == "ming":
            uzs = val * 1_000.0
        elif unit in ("mln", "million"):
            uzs = val * 1_000_000.0
        else:
            uzs = val
        category = "Mexanizatsiya / Ish haqi" if any(w in lower for w in ("traktor", "ishchi", "aka", "haydov")) else "Agro-xarajat"
        expenses.append(
            {
                "category": category,
                "description": f"Ovozli yozuv ({contour}): {text[:90]}",
                "amount_uzs": round(uzs, 0),
                "amount_usd": round(uzs / USD_TO_UZS, 2),
                "export_to_1c_ready": True,
            }
        )

    # 3. Extract agronomic operations (e.g., "2 tonna go'ng", "150 kg selitra", "sug'ordik")
    agro_ops: list[dict[str, Any]] = []
    qty_match = re.search(r"(\d+(?:[.,]\d+)?)\s*(tonna|t|kg|litr|l)\s+([a-zA-Z'‘`oʻgʻ]+)", lower)
    if qty_match:
        agro_ops.append(
            {
                "contour": contour,
                "operation": f"O'g'itlash / Ishlov ({qty_match.group(3)})",
                "quantity": f"{qty_match.group(1)} {qty_match.group(2)} {qty_match.group(3)}",
            }
        )
    elif any(w in lower for w in ("sug'or", "suv ber", "hayda", "chopiq")):
        agro_ops.append(
            {
                "contour": contour,
                "operation": "Agrotexnik tadbir (ovozli qayd)",
                "quantity": "1 amal",
            }
        )

    # 4. Detect crop disease / symptom
    symptom: str | None = None
    agronomist_reply_uz = "Barcha ma'lumotlar 1C buxgalteriya va agro-kartaga yozildi."
    photo_requested = False

    if any(w in lower for w in ("sariq dog", "sarg'ay", "dog'", "kasal", "qurt", "shira", "chiri")):
        symptom = "Bargda sariq dog' / Xloroz yoki zamburug'li kasallik shubhasi"
        photo_requested = True
        agronomist_reply_uz = (
            f"Assalomu alaykum! {contour} bo'yicha ma'lumotlar 1C jurnaliga va agro-kartaga kiritildi. "
            f"Barglardagi sariq dog'lar azot/temir yetishmovchiligi (xloroz) yoki zamburug'li kasallik belgisi bo'lishi mumkin. "
            f"Iltimos, kasallangan bargning 1 ta yaqin rasmini yuboring — NVIDIA Vision AI aniq tashxis qo'yib, "
            f"EU MRL standartiga mos xavfsiz davolash sxemasini (masalan, bargdan kaliy/temir xelat yoki bio-fungitsid) hisoblab beradi."
        )

    active_ledger = ledger or UzbekistanGovTechLedger()
    active_ledger.record_voice_actions(
        district=district,
        farm_name=farm_name,
        contour=contour,
        expenses=expenses,
        agro_ops=agro_ops,
        symptom=symptom,
    )
    district_stats = active_ledger.get_district_dashboard(district)

    return {
        "district": district,
        "farm_name": farm_name,
        "contour": contour,
        "transcript_uz": text,
        "accounting_1c_entries": expenses,
        "agrotech_card_entries": agro_ops,
        "disease_triage": {
            "symptom_detected": symptom,
            "photo_requested_for_vision_ai": photo_requested,
            "agronomist_reply_uz": agronomist_reply_uz,
        },
        "district_dashboard_live": district_stats,
    }
