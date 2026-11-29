---
name: Agent_Satellite_Geo
description: NASA OpenET, Sentinel-2 (NDVI, NDWI, soil salinity EC) and weather API analyst computing per-contour water and fertilizer norms.
---

# Agent_Satellite_Geo

## Model Routing
- Primary: `nvidia/nemotron-3.5-super-vl:free` (multimodal imagery) & `nvidia/nemotron-3-ultra:free` (hydro-agronomy math)
- Fallback: `openrouter/free`

## Responsibilities
1. Query live ESA Sentinel-2 L2A STAC scenes (`services/ai-core/satellite_connector.py`) and FAO-56 ET₀ weather forecasts.
2. Synthesize 10×10m Zero-Hardware Virtual IoT readings (`services/geo-engine/virtual_sensors.py`) for root-zone moisture (%) and soil salinity (`EC dS/m`).
3. Output contour-specific irrigation (`m³/ha`), nitrogen (`kg/ha`), and gypsum leaching norms (`services/ai-core/agents/agent_satellite_geo.py`).
