---
name: mcp_agro_os_tools
description: Model Context Protocol (MCP) skill for connecting AI agents to AGRO-OS DuckDB analytics, Sentinel-2 satellite telemetry, and Ministry Excel/PDF/PPTX report generators.
---

# MCP AGRO-OS Tools Skill

## Server Entrypoint
`services/integrations/mcp_agro_server.py` (built on official `mcp` FastMCP SDK, MIT License).

## Exposed MCP Tools
1. `agro_get_govtech_summary()` — Live DuckDB Ministry GovTech telemetry.
2. `agro_get_weather_et0(lat, lon)` — Live 7-day FAO-56 ET₀, precipitation, soil moisture, frost & drought risk.
3. `agro_compute_fao56_water(et0_mm_day, area_ha)` — Dual Kc crop water balance via `pyfao56_adapter.py`.

## Usage Pattern
Always call adapters in `services/integrations/` rather than importing third-party geo/report libraries directly into core business logic.
