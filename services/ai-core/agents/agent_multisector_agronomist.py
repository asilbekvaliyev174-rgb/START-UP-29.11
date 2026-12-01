"""Agent_Multisector_Agronomist: Multi-Sector RAG & Vision Disease Diagnosis Agent.

Covers Crops (dehqonchilik), Orchards (bog'dorchilik), Greenhouses (issiqxona),
and Livestock (chorvachilik) with built-in domain RAG knowledge, NVIDIA Nemotron
Vision routing, and Deterministic Symbolic Safety verification.
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

SERVICES_DIR = Path(__file__).resolve().parents[2]
for sub in ("ai-core", "agro-verticals"):
    p = str(SERVICES_DIR / sub)
    if p not in sys.path:
        sys.path.insert(0, p)

from guardrails.deterministic_guardrails import verify_agro_prescription
from livestock_engine import optimize_livestock_ration
from model_router import NemotronModelRouter, TaskComplexity
from orchard_greenhouse_engine import compute_greenhouse_and_orchard_control

# Multisector Domain RAG Knowledge Base
MULTISECTOR_RAG_KB: dict[str, dict[str, str]] = {
    "crops": {
        "yellow_leaf_spot": "Nitrogen/Iron chlorosis or Septoria/Rust fungal stress. Apply foliar Potassium Nitrate (10 kg/ha) or Azoxystrobin (0.8 L/ha, PHI 14d).",
        "salinity_burn": "High soil EC (>4 dS/m). Apply Gypsum (1.5-2.0 t/ha) + organic humate leaching before sowing.",
    },
    "orchard": {
        "frost_risk": "At Tmin <= 0.5°C activate overhead micro-sprinklers or wind machines to protect blossom buds.",
        "export_caliber": "Target Brix >= 16.0 and caliber >= 24mm via potassium foliar boost 25 days pre-harvest.",
    },
    "greenhouse": {
        "vpd_management": "Maintain VPD between 0.45 and 1.25 kPa and enrich CO2 to 900 ppm during peak sunlight.",
    },
    "livestock": {
        "dairy_tmr": "Balance Total Mixed Ration at 16.5-17.0% crude protein and 55:45 forage-to-concentrate ratio.",
    },
}


class Agent_Multisector_Agronomist:
    """Multisector RAG & Vision expert for crops, orchards, greenhouses, and livestock."""

    name = "Agent_Multisector_Agronomist"
    role = "Multisector Agronomy, Veterinary & Vision Diagnostics Specialist"

    def __init__(self, router: NemotronModelRouter | None = None) -> None:
        self.router = router or NemotronModelRouter()

    def retrieve_knowledge(self, sector: str, query: str) -> list[str]:
        sector_docs = MULTISECTOR_RAG_KB.get(sector.lower(), MULTISECTOR_RAG_KB["crops"])
        q = query.lower()
        hits = [v for k, v in sector_docs.items() if any(tok in q for tok in k.split("_"))]
        return hits or list(sector_docs.values())

    def diagnose_and_prescribe(
        self,
        *,
        sector: str = "crops",
        symptom_or_query: str = "Barglarda sariq dog' paydo bo'lyapti",
        image_url: str | None = None,
        proposed_substance: str = "potassium_nitrate",
        proposed_dose_per_ha: float = 10.0,
        days_to_harvest: int = 35,
        use_llm: bool = False,
    ) -> dict[str, Any]:
        rag_context = self.retrieve_knowledge(sector, symptom_or_query)
        safety_cert = verify_agro_prescription(
            substance=proposed_substance,
            dose_per_ha=proposed_dose_per_ha,
            days_to_harvest=days_to_harvest,
            export_target_eu=True,
        )

        vertical_telemetry: dict[str, Any] = {}
        if sector == "livestock":
            vertical_telemetry = optimize_livestock_ration(
                farm_name="Agro-OS Livestock Unit", herd_size=100
            )
        elif sector in ("greenhouse", "orchard"):
            vertical_telemetry = compute_greenhouse_and_orchard_control(
                facility_name="Agro-OS Facility", facility_type=sector
            )

        ai_advice = f"RAG Protocol ({sector}): " + " ".join(rag_context)
        model_used = "local-multisector-rag"
        if use_llm:
            tier = TaskComplexity.VISION if image_url else TaskComplexity.FAST
            res = self.router.invoke(
                prompt=(
                    f"Sector: {sector}\nSymptom/Query: {symptom_or_query}\n"
                    f"RAG Reference: {rag_context}\nSafety Check: {safety_cert.status}\n"
                    "Give a concise 2-sentence treatment plan."
                ),
                image_url=image_url,
                prefer=tier,
                max_tokens=300,
            )
            ai_advice = res["content"]
            model_used = res["model_used"]

        return {
            "agent": self.name,
            "sector": sector,
            "rag_hits": rag_context,
            "safety_verification": safety_cert.to_dict(),
            "vertical_telemetry": vertical_telemetry,
            "treatment_plan": ai_advice,
            "model_used": model_used,
        }
