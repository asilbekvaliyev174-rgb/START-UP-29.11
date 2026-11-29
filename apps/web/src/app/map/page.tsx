"use client";

import React, { useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { Badge, Button, Card } from "@/components/ui/primitives";

type Layer = "rgb" | "ndvi" | "ndwi" | "salinity";

interface Point {
  x: number;
  y: number;
}

const API_BASE = process.env.NEXT_PUBLIC_AI_CORE_URL || "http://localhost:8000";

const LAYER_STYLES: Record<Layer, { label: string; bg: string; fill: string; stroke: string }> = {
  rgb: {
    label: "True Color (RGB)",
    bg: "from-[#173023] via-[#1f3b26] to-[#13261c]",
    fill: "rgba(16, 185, 129, 0.28)",
    stroke: "#34d399",
  },
  ndvi: {
    label: "Sentinel-2 NDVI (Vegetatsiya)",
    bg: "from-[#14532d] via-[#3f6212] to-[#713f12]",
    fill: "rgba(132, 204, 22, 0.35)",
    stroke: "#a3e635",
  },
  ndwi: {
    label: "NDWI (Suv Stressi)",
    bg: "from-[#0c4a6e] via-[#155e75] to-[#1e3a5f]",
    fill: "rgba(56, 189, 248, 0.35)",
    stroke: "#38bdf8",
  },
  salinity: {
    label: "Virtual IoT Sho‘rlanish (NDSI/EC)",
    bg: "from-[#451a03] via-[#78350f] to-[#431407]",
    fill: "rgba(251, 191, 36, 0.35)",
    stroke: "#fbbf24",
  },
};

export default function InteractiveGISMapPage() {
  const { t } = useLocale();
  const [layer, setLayer] = useState<Layer>("ndvi");
  const [points, setPoints] = useState<Point[]>([
    { x: 140, y: 90 },
    { x: 420, y: 110 },
    { x: 460, y: 290 },
    { x: 180, y: 310 },
  ]);
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<Record<string, unknown> | null>(null);

  function handleCanvasClick(e: React.MouseEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 640);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 380);
    setPoints((prev) => [...prev, { x, y }]);
  }

  // Shoelace area estimate scaled to Fergana Valley hectares
  const areaHa = (() => {
    if (points.length < 3) return 0;
    let sum = 0;
    for (let i = 0; i < points.length; i++) {
      const j = (i + 1) % points.length;
      sum += points[i].x * points[j].y - points[j].x * points[i].y;
    }
    return Number((Math.abs(sum) / 2 / 1150).toFixed(1));
  })();

  async function analyzeParcel() {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/deeptech/full-council`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          parcel_id: "UZ-GIS-DRAWN-01",
          region: "Fergana Valley (Oltiariq)",
          lat: 40.3864,
          lon: 71.7864,
          area_ha: Math.max(5, areaHa || 50),
          crop_type: "Winter Wheat / Orchard",
          mode: "farmer",
          use_llm: false,
        }),
      });
      setAnalysis(await res.json());
    } finally {
      setLoading(false);
    }
  }

  const style = LAYER_STYLES[layer];

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge>3D GIS / Sentinel-2 L2A Workbench</Badge>
          <h1 className="mt-2 text-2xl font-bold text-white">{t.map.title}</h1>
          <p className="mt-1 text-xs text-emerald-200/75">{t.map.drawHint}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setPoints([])}>
            {t.map.clearBtn}
          </Button>
          <Button onClick={analyzeParcel} disabled={loading || points.length < 3}>
            {loading ? "Tahlil qilinmoqda..." : t.map.analyzeBtn}
          </Button>
        </div>
      </div>

      {/* Layer Switcher */}
      <div className="mt-5 flex flex-wrap gap-2">
        {(Object.keys(LAYER_STYLES) as Layer[]).map((k) => (
          <button
            key={k}
            onClick={() => setLayer(k)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              layer === k
                ? "border-emerald-400 bg-emerald-500 text-emerald-950"
                : "border-emerald-900 bg-emerald-950/50 text-emerald-200 hover:bg-emerald-900/50"
            }`}
          >
            {LAYER_STYLES[k].label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between text-xs text-emerald-300">
            <span>Koordinata markazi: 40.3864°N, 71.7864°E (Farg‘ona)</span>
            <span>
              Nuqtalar: <b>{points.length}</b> • Maydon: <b>{areaHa} ga</b>
            </span>
          </div>
          <svg
            viewBox="0 0 640 380"
            onClick={handleCanvasClick}
            className={`h-[380px] w-full cursor-crosshair rounded-xl border border-emerald-800/80 bg-gradient-to-br ${style.bg}`}
          >
            {/* Subtle GIS Coordinate Grid */}
            {[80, 160, 240, 320, 400, 480, 560].map((gx) => (
              <line key={gx} x1={gx} y1={0} x2={gx} y2={380} stroke="rgba(255,255,255,0.08)" />
            ))}
            {[76, 152, 228, 304].map((gy) => (
              <line key={gy} x1={0} y1={gy} x2={640} y2={gy} stroke="rgba(255,255,255,0.08)" />
            ))}

            {points.length >= 2 && (
              <polygon
                points={points.map((p) => `${p.x},${p.y}`).join(" ")}
                fill={style.fill}
                stroke={style.stroke}
                strokeWidth={2.5}
              />
            )}
            {points.map((p, idx) => (
              <circle key={idx} cx={p.x} cy={p.y} r={5} fill="#ffffff" stroke={style.stroke} strokeWidth={2} />
            ))}
          </svg>
        </Card>

        <Card>
          <h2 className="text-sm font-bold text-white">Kontur Telemetriyasi</h2>
          <p className="mt-1 text-xs text-emerald-200/70">
            Faol qatlam: <span className="text-emerald-300">{style.label}</span>
          </p>
          {analysis ? (
            <pre className="mt-4 max-h-80 overflow-auto rounded-xl bg-black/50 p-3 text-[11px] text-emerald-200">
              {JSON.stringify(
                {
                  satellite: analysis.satellite_meta,
                  virtual_iot: analysis.virtual_iot,
                  pareto_winner: (analysis.pareto_council as Record<string, unknown>)?.selected_scenario,
                },
                null,
                2
              )}
            </pre>
          ) : (
            <p className="mt-6 text-xs leading-relaxed text-emerald-200/70">
              Xaritada kontur chizib, <b>{t.map.analyzeBtn}</b> tugmasini bosing — jonli ESA Sentinel-2 L2A piksellari va Virtual IoT hisoboti shu yerda chiqadi.
            </p>
          )}
        </Card>
      </div>
    </main>
  );
}
