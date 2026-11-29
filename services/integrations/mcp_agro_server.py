"""Model Context Protocol (MCP) Server for TERRA-MIND AI (AGRO-OS GLOBAL).

Built on the official open-source `mcp` SDK (MIT License), exposing AGRO-OS
DuckDB telemetry, Sentinel-2 satellite queries, and FAO-56 water balance tools
to any MCP-compatible AI Agent or IDE.
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

from mcp.server.mcpserver import MCPServer

ROOT_DIR = Path(__file__).resolve().parents[2]
for rel in ("services/ai-core", "services/integrations"):
    p = str(ROOT_DIR / rel)
    if p not in sys.path:
        sys.path.insert(0, p)

from geo_engine import DigitalTwinStore  # noqa: E402
from pyfao56_adapter import FAO56PhysicsAdapter  # noqa: E402
from satellite_connector import fetch_agro_weather_et0  # noqa: E402

mcp = MCPServer("TERRA-MIND AI (AGRO-OS GLOBAL) MCP Server")
_store = DigitalTwinStore()
_fao = FAO56PhysicsAdapter()


@mcp.tool()
def agro_get_govtech_summary() -> dict[str, Any]:
    """Return aggregated Ministry GovTech Digital Twin metrics from local DuckDB."""
    return _store.get_govtech_summary()


@mcp.tool()
def agro_get_weather_et0(lat: float = 40.3864, lon: float = 71.7864) -> dict[str, Any]:
    """Fetch live 7-day FAO-56 evapotranspiration, precipitation, and frost/drought risk."""
    return fetch_agro_weather_et0(lat, lon)


@mcp.tool()
def agro_compute_fao56_water(et0_mm_day: float = 3.2, area_ha: float = 50.0) -> dict[str, Any]:
    """Compute dual crop-coefficient water balance via pyfao56 adapter."""
    return _fao.compute_dual_kc_water_balance(et0_mm_day=et0_mm_day, area_ha=area_ha)


if __name__ == "__main__":
    mcp.run()
