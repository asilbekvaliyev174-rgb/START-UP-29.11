"""Local ERP Bridge: 1C:Buxgalteriya, Didox (E-Invoice), Soliq & Bank-Klient XML/CSV Parser.

Imports local XML/CSV invoices directly on the accountant's PC, audits VAT (QQS 12%)
and expense anomalies against parcel unit economics, and writes reconciled records
into the offline DuckDB ledger.
"""

from __future__ import annotations

import csv
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any

USD_TO_UZS = 12_850.0


def parse_didox_1c_xml(xml_content: str) -> dict[str, Any]:
    """Parse a Didox / 1C electronic invoice (Hisob-faktura) XML and audit VAT (12%)."""
    root = ET.fromstring(xml_content.strip())
    invoice_no = root.findtext("InvoiceNumber", default="INV-UNKNOWN")
    seller_inn = root.findtext("SellerINN", default="000000000")
    buyer_inn = root.findtext("BuyerINN", default="000000000")
    parcel_id = root.findtext("ParcelID", default="UZ-OLTIARIQ-04")

    items: list[dict[str, Any]] = []
    subtotal_uzs = 0.0
    declared_vat_uzs = 0.0

    for item_el in root.findall(".//Item"):
        name = item_el.findtext("Name", default="Agro-tovar")
        qty = float(item_el.findtext("Quantity", default="1"))
        unit_price = float(item_el.findtext("UnitPriceUZS", default="0"))
        vat_rate = float(item_el.findtext("VatRatePct", default="12"))
        line_sub = round(qty * unit_price, 2)
        line_vat = round(line_sub * (vat_rate / 100.0), 2)
        subtotal_uzs += line_sub
        declared_vat_uzs += line_vat
        items.append(
            {
                "name": name,
                "quantity": qty,
                "unit_price_uzs": unit_price,
                "subtotal_uzs": line_sub,
                "vat_uzs": line_vat,
            }
        )

    expected_vat_12 = round(subtotal_uzs * 0.12, 2)
    vat_discrepancy = round(abs(declared_vat_uzs - expected_vat_12), 2)
    audit_status = "AUDIT_PASSED" if vat_discrepancy < 100.0 else "VAT_DISCREPANCY_REVIEW"

    return {
        "bridge": "1C:Buxgalteriya / Didox / Soliq Local Bridge",
        "invoice_number": invoice_no,
        "seller_inn": seller_inn,
        "buyer_inn": buyer_inn,
        "parcel_id": parcel_id,
        "items_count": len(items),
        "subtotal_uzs": round(subtotal_uzs, 0),
        "vat_uzs": round(declared_vat_uzs, 0),
        "grand_total_uzs": round(subtotal_uzs + declared_vat_uzs, 0),
        "grand_total_usd": round((subtotal_uzs + declared_vat_uzs) / USD_TO_UZS, 2),
        "soliq_vat_audit_status": audit_status,
        "items": items,
    }


def import_bank_client_csv(csv_path: str | Path) -> dict[str, Any]:
    """Import Bank-Klient CSV statement locally and summarize cashflow."""
    inflow_uzs = 0.0
    outflow_uzs = 0.0
    rows_count = 0
    with Path(csv_path).open("r", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            rows_count += 1
            amt = float(row.get("amount_uzs", 0))
            if row.get("direction", "out").lower() == "in":
                inflow_uzs += amt
            else:
                outflow_uzs += amt
    return {
        "rows_imported": rows_count,
        "total_inflow_uzs": round(inflow_uzs, 0),
        "total_outflow_uzs": round(outflow_uzs, 0),
        "net_cashflow_uzs": round(inflow_uzs - outflow_uzs, 0),
    }
