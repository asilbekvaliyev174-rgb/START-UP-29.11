"""Agent_Global_Exporter: GlobalG.A.P., Organic, Halal & Digital Export Passport Agent."""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

SERVICES_DIR = Path(__file__).resolve().parents[2]
for sub in ("ai-core", "agro-verticals", "uzbekistan-govtech"):
    p = str(SERVICES_DIR / sub)
    if p not in sys.path:
        sys.path.insert(0, p)

from carbon_traceability_engine import generate_carbon_and_traceability_passport
from guardrails.deterministic_guardrails import verify_agro_prescription


class Agent_Global_Exporter:
    """Verifies GlobalG.A.P., Organic, and Halal compliance and issues QR Digital Passports."""

    name = "Agent_Global_Exporter"
    role = "International Trade Compliance & Traceability Auditor"

    def certify_export_lot(
        self,
        *,
        farm_name: str,
        parcel_id: str,
        crop_type: str,
        area_ha: float,
        lot_weight_tons: float = 22.0,
        last_substance: str = "potassium_nitrate",
        last_dose_per_ha: float = 10.0,
        days_to_harvest: int = 45,
        organic_practices: bool = True,
        halal_clean_processing: bool = True,
    ) -> dict[str, Any]:
        mrl_check = verify_agro_prescription(
            substance=last_substance,
            dose_per_ha=last_dose_per_ha,
            days_to_harvest=days_to_harvest,
            export_target_eu=True,
        )
        passport = generate_carbon_and_traceability_passport(
            farm_name=farm_name,
            parcel_id=parcel_id,
            crop_type=crop_type,
            area_ha=area_ha,
            lot_weight_tons=lot_weight_tons,
            uses_no_till_organic=organic_practices,
        )
        standards = {
            "GlobalGAP_EU_MRL": "PASS" if mrl_check.eu_export_safe else "HOLD",
            "EU_USDA_Organic": "PASS" if (organic_practices and mrl_check.eu_export_safe) else "CONVENTIONAL_ONLY",
            "Halal_GCC_Standard": "PASS" if halal_clean_processing else "PENDING_AUDIT",
        }
        return {
            "agent": self.name,
            "standards_audit": standards,
            "mrl_safety_certificate": mrl_check.to_dict(),
            "digital_export_passport": {
                "passport_id": passport["passport_id"],
                "qr_verification_url": passport["qr_verification_url"],
                "blockchain_sha256": passport["blockchain_sha256"],
                "carbon_credits_usd_yr": passport["carbon_credits"]["estimated_annual_carbon_income_usd"],
            },
            "export_clearance": "CLEARED_FOR_EU_GCC_FOB" if mrl_check.eu_export_safe else "EXPORT_HOLD",
        }
