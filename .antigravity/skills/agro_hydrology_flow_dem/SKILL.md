---
name: agro-hydrology-flow-dem
description: Ultra-HD sub-meter satellite zoom (z=20), live Copernicus 30m DEM D8 downhill water flow vectors, OpenStreetMap irrigation canal mapping, and physical water-fate loss accounting for TERRA-MIND AI.
---

# Agro-Hydrology DEM Water Flow & Ultra-HD Satellite Skill

## Capabilities
1. **Ultra-HD Sub-Meter Satellite Tiles:** Renders `z=20` (~0.3m/pixel) satellite imagery with 3D pitch (`55°`) so agronomists and ministries inspect individual orchard rows, irrigation furrows, and canal gates.
2. **Real Copernicus 30m DEM D8 Flow Direction:** Samples a 7×7 elevation matrix via Open-Meteo Elevation API (`https://api.open-meteo.com/v1/elevation`), computes steepest-descent D8 downhill flow vectors and flow accumulation, and identifies:
   - Highest elevation water intake gate (`Suv Kirish Shlyuzi`)
   - Waterlogging / ponding sink (`Suv To‘planish Zonasi`)
   - Downhill tailwater runoff exit (`Oqova Isrof Chiqishi`)
3. **Live OpenStreetMap Irrigation Canals:** Queries Overpass API (`waterway~"canal|river|stream|drain|ditch"`) to visualize real feeding canals and drainage collectors with animated flowing dashes.
4. **Physical Water-Fate Accounting:** Quantifies exact `m³` lost to canal seepage and slope runoff under traditional furrow irrigation vs. AI-controlled drip/gate scheduling.
