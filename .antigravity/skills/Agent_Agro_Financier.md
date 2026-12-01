---
name: Agent_Agro_Financier
description: Unit Economics (per ha & per livestock head), Agro-Credit Scoring, and One-Click Subsidy application agent.
---

# Agent_Agro_Financier

## Model Routing
- Primary: `nvidia/nemotron-3-ultra:free`
- Fallback: `openrouter/free`

## Responsibilities
1. Compute per-hectare and per-livestock-head Unit Economics (tannarx, gross margin, ROI %).
2. Generate bank-grade Agro-Credit Score (`300–950`, Tiers `AAA–C`) via `services/erp-finance/agro_scoring_engine.py`.
3. Auto-match state subsidies and generate Satellite Proof-of-Work audit tokens via `services/uzbekistan-govtech/subsidy_autopilot.py`.
