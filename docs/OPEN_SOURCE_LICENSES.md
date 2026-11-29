# Open-Source SBOM & Commercial SaaS License Audit

All third-party libraries integrated into **TERRA-MIND AI (AGRO-OS GLOBAL)** use permissive, commercial-SaaS-safe licenses (**MIT**, **Apache-2.0**, **BSD-3-Clause**, or **CC0-1.0**). Zero copyleft (GPL/AGPL) dependencies are embedded in proprietary business logic.

| Layer | Package / Repo | License | Adapter / Location |
| :--- | :--- | :--- | :--- |
| **AI & Agents** | `openai`, `langgraph`, `pydantic`, `nemoguardrails` | MIT / Apache-2.0 | `services/ai-core/` |
| **MCP Protocol** | `mcp` + `modelcontextprotocol/servers` | MIT | `services/integrations/mcp_agro_server.py` |
| **Geospatial & Satellite** | `pystac-client`, `planetary-computer`, `geopandas`, `shapely`, `rasterio`, `folium` | MIT / BSD-3-Clause / Apache-2.0 | `services/ai-core/satellite_connector.py` |
| **Agro-Physics** | `pyfao56` (USDA-ARS) | CC0-1.0 (Public Domain) | `services/integrations/pyfao56_adapter.py` |
| **Documents & Reports** | `pdfplumber`, `openpyxl`, `reportlab`, `python-pptx` | MIT / BSD-3-Clause | `services/integrations/document_reports_adapter.py` |
| **Database & Backend** | `fastapi`, `uvicorn`, `duckdb`, `sqlalchemy` | MIT / BSD | `services/api-gateway/` |
| **Web Frontend** | `next`, `tailwindcss`, `lucide-react`, `cmdk`, `maplibre-gl` | MIT / ISC / BSD-3-Clause | `apps/web/` |
| **Desktop & Mobile** | `tauri`, `expo`, `react-native` | MIT / Apache-2.0 | `apps/desktop/`, `apps/mobile/` |
