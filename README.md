# TERRA-MIND AI (AGRO-OS GLOBAL)

**Geo-Financial Digital Twin** platform unifying satellite agronomy (NDVI/NDWI), autonomous NVIDIA Nemotron multi-agent reasoning, farmer 1C/ERP financial accounting, Ministry GovTech oversight, and GlobalG.A.P./EU export compliance.

## Architecture

```
agro-os-global/
├── .antigravity/skills/     # 5 specialized AI Agent Skills
├── services/ai-core/        # FastAPI + LangGraph 5-agent orchestrator + NVIDIA Nemotron Router + NeMo Guardrails
├── apps/web/                # Next.js + Tailwind CSS (GovTech Ministry & Farmer Dashboard)
├── apps/desktop/            # Tauri + Python DuckDB offline sync & drone/1C processor
└── apps/mobile/             # React Native (Expo) offline-first field companion
```

## Quick Start

```bash
# 1. Activate Python environment
source .venv/bin/activate

# 2. Run AI Core API
uvicorn services.ai-core.main:app --host 0.0.0.0 --port 8000 --reload
```
