"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Download,
  Droplets,
  FileText,
  Landmark,
  LayoutDashboard,
  Map as MapIcon,
  Microscope,
  PenTool,
  Plus,
  Trash2,
  Truck,
  Upload,
} from "lucide-react";
import {
  computeOneSoilVraAndRoi,
  computeTurfMetrics,
  DEMO_FIELDS,
  generateOptimalAbLines,
  ONESOIL_CROPS,
  openPdfAgronomReport,
  type DemoFieldItem,
  type OneSoilCrop,
  type OneSoilLayer,
} from "@/lib/onesoilEngine";
import { analyzeRealWaterFlowDem, type WaterFlowAnalysis } from "@/lib/waterFlowDem";
import { fetchLiveAgroClimate } from "@/lib/geoAnalytics";

const OneSoilWorkspaceMap = dynamic(() => import("@/components/OneSoilWorkspaceMap"), {
  ssr: false,
  loading: () => <div className="skeleton-shimmer h-full w-full" />,
});

function extractPolygonRing(geojson: unknown): [number, number][] | null {
  const g = geojson as Record<string, unknown>;
  if (!g) return null;
  if (g.type === "FeatureCollection" && Array.isArray(g.features) && g.features.length > 0) {
    return extractPolygonRing(g.features[0]);
  }
  if (g.type === "Feature" && g.geometry) return extractPolygonRing(g.geometry);
  if (g.type === "Polygon" && Array.isArray(g.coordinates) && Array.isArray(g.coordinates[0])) {
    return (g.coordinates[0] as number[][]).map((c) => [Number(c[0]), Number(c[1])]);
  }
  return null;
}

export default function OneSoilInteractiveAgroWorkspace() {
  const [fields, setFields] = useState<DemoFieldItem[]>(DEMO_FIELDS);
  const [activeFieldId, setActiveFieldId] = useState<string>(DEMO_FIELDS[0].id);
  const [polygon, setPolygon] = useState<[number, number][]>(DEMO_FIELDS[0].polygon);
  const [crop, setCrop] = useState<OneSoilCrop>(DEMO_FIELDS[0].crop);
  const [activeLayer, setActiveLayer] = useState<OneSoilLayer>("ndvi");
  const [drawMode, setDrawMode] = useState<boolean>(false);
  const [fitNonce, setFitNonce] = useState<number>(1);
  const [soilMoisturePct, setSoilMoisturePct] = useState<number>(24.4);
  const [et0_7d_mm, setEt0_7d_mm] = useState<number>(30.2);
  const [waterFlow, setWaterFlow] = useState<WaterFlowAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const activeField = fields.find((f) => f.id === activeFieldId) || fields[0];
  const turfMetrics = computeTurfMetrics(polygon);
  const abInfo = generateOptimalAbLines(polygon);
  const { zones, roi } = computeOneSoilVraAndRoi(turfMetrics.areaHa, crop, abInfo.linesCount);

  const runLivePhysics = useCallback(async (poly: [number, number][]) => {
    if (poly.length < 3) return;
    setAnalyzing(true);
    try {
      const m = computeTurfMetrics(poly);
      const [climate, wf] = await Promise.all([
        fetchLiveAgroClimate(m.centroid[1], m.centroid[0]),
        analyzeRealWaterFlowDem(poly, m.areaHa),
      ]);
      setSoilMoisturePct(climate.soilMoisturePct);
      setEt0_7d_mm(climate.et0_7d_mm);
      setWaterFlow(wf);
    } finally {
      setAnalyzing(false);
    }
  }, []);

  useEffect(() => {
    if (!drawMode && polygon.length >= 3) {
      runLivePhysics(polygon);
    }
  }, [polygon, drawMode, runLivePhysics]);

  function selectField(id: string) {
    const f = fields.find((x) => x.id === id);
    if (!f) return;
    setActiveFieldId(f.id);
    setPolygon(f.polygon);
    setCrop(f.crop);
    setDrawMode(false);
    setFitNonce((n) => n + 1);
  }

  function toggleDraw() {
    if (!drawMode) {
      setPolygon([]);
      setDrawMode(true);
    } else {
      setDrawMode(false);
      if (polygon.length >= 3) {
        const newId = `custom-${Date.now().toString().slice(-4)}`;
        const newField: DemoFieldItem = {
          id: newId,
          name: `Mening dalam #${fields.length + 1}`,
          region: "Foydalanuvchi konturi",
          crop,
          polygon,
        };
        setFields((prev) => [newField, ...prev]);
        setActiveFieldId(newId);
        setFitNonce((n) => n + 1);
      }
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      let ring: [number, number][] | null = null;
      if (file.name.toLowerCase().endsWith(".zip")) {
        const shpMod = await import("shpjs");
        const shp = shpMod.default || shpMod;
        const parsed = await shp(await file.arrayBuffer());
        ring = extractPolygonRing(Array.isArray(parsed) ? parsed[0] : parsed);
      } else {
        ring = extractPolygonRing(JSON.parse(await file.text()));
      }
      if (ring && ring.length >= 3) {
        const id = `upload-${Date.now().toString().slice(-4)}`;
        const uploaded: DemoFieldItem = {
          id,
          name: file.name.replace(/\.[^.]+$/, ""),
          region: "Yuklangan kontur",
          crop,
          polygon: ring,
        };
        setFields((prev) => [uploaded, ...prev]);
        setActiveFieldId(id);
        setPolygon(ring);
        setDrawMode(false);
        setFitNonce((n) => n + 1);
      }
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function exportGeoJson() {
    const fc = {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          geometry: { type: "Polygon", coordinates: [polygon] },
          properties: {
            fieldName: activeField.name,
            areaHa: turfMetrics.areaHa,
            crop: ONESOIL_CROPS[crop].label,
            roiSavedUzs: roi.totalSavedUzs,
            roiSavedUsd: roi.totalSavedUsd,
            vraZones: zones,
          },
        },
        ...abInfo.fc.features,
      ],
    };
    const blob = new Blob([JSON.stringify(fc, null, 2)], { type: "application/geo+json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `TERRA_MIND_${activeField.id}.geojson`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportPdf() {
    openPdfAgronomReport({
      fieldName: activeField.name,
      areaHa: turfMetrics.areaHa,
      perimeterM: turfMetrics.perimeterM,
      cropLabel: ONESOIL_CROPS[crop].label,
      fertName: ONESOIL_CROPS[crop].fertName,
      zones,
      roi,
      elevationText: waterFlow
        ? `${waterFlow.maxElevationM} m → ${waterFlow.minElevationM} m (${waterFlow.avgSlopePct}% qiyalik, ${waterFlow.dominantDirectionUz})`
        : "Copernicus 30m DEM",
    });
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0b1210] text-slate-100">
      {/* 1. Far-Left 54px OneSoil Icon Rail */}
      <aside className="flex w-[54px] shrink-0 flex-col items-center justify-between border-r border-white/10 bg-[#0d1714] py-3">
        <div className="flex flex-col items-center gap-2.5">
          <Link
            href="/"
            title="TERRA-MIND AI — Dalalarim"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-xs font-black text-slate-950 shadow-md"
          >
            TM
          </Link>
          <div className="my-1 h-px w-6 bg-white/10" />
          {[
            { href: "/", label: "Dalalar (80/20 GIS)", icon: MapIcon, active: true },
            { href: "/phytopathology", label: "AI Fitopatologiya (Taranis)", icon: Microscope },
            { href: "/hydrology", label: "Aqlli Sug‘orish & Iqlim", icon: Droplets },
            { href: "/yield-logistics", label: "Hosil & cuOpt Logistika", icon: Truck },
            { href: "/ministry-demo", label: "Vazirlik & Bank (B2G/B2F)", icon: Landmark },
            { href: "/dashboard", label: "Boshqaruv Markazi", icon: LayoutDashboard },
          ].map(({ href, label, icon: Icon, active }) => (
            <Link
              key={href}
              href={href}
              title={label}
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                active
                  ? "bg-emerald-500/20 text-emerald-400"
                  : "text-slate-400 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
            </Link>
          ))}
        </div>
        <span className="font-mono-num text-[9px] font-bold text-emerald-500">2026</span>
      </aside>

      {/* 2. Left 330px OneSoil Analytics & Live ROI Side Panel (~20% width) */}
      <section className="flex w-[330px] shrink-0 flex-col overflow-y-auto border-r border-white/10 bg-[#0f1916] p-4">
        {/* Panel Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-white">Mening dalalarim</h1>
            <p className="font-mono-num text-[11px] text-emerald-400">
              Mavsum 2026 • {turfMetrics.areaHa} ga • {turfMetrics.perimeterM.toLocaleString()} m
            </p>
          </div>
          {analyzing && (
            <span className="h-2.5 w-2.5 animate-ping rounded-full bg-emerald-400" />
          )}
        </div>

        {/* Draw & Upload Actions (OneSoil Green Pill CTA) */}
        <div className="mt-3 flex gap-2">
          <input
            ref={fileRef}
            type="file"
            accept=".geojson,.json,.zip"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            onClick={toggleDraw}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition ${
              drawMode
                ? "bg-amber-500 text-slate-950"
                : "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
            }`}
          >
            {drawMode ? <PenTool className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            <span>{drawMode ? `Yakunlash (${polygon.length})` : "+ Dala chizish"}</span>
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            title="GeoJSON / Shapefile (.zip) yuklash"
            className="flex items-center justify-center rounded-full border border-white/15 px-3 py-2 text-xs text-slate-200 hover:border-emerald-500"
          >
            <Upload className="h-3.5 w-3.5" />
          </button>
          {drawMode && polygon.length > 0 && (
            <button
              onClick={() => setPolygon([])}
              className="flex items-center justify-center rounded-full border border-rose-500/40 px-2.5 text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Field List */}
        <div className="mt-3 space-y-1.5">
          {fields.map((f) => {
            const active = f.id === activeFieldId;
            return (
              <button
                key={f.id}
                onClick={() => selectField(f.id)}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${
                  active
                    ? "border-emerald-500 bg-emerald-500/15 text-white"
                    : "border-white/10 bg-white/[0.02] text-slate-300 hover:border-white/25"
                }`}
              >
                <div className="truncate pr-2">
                  <p className="truncate font-bold">{f.name}</p>
                  <p className="text-[10px] text-slate-400">{f.region}</p>
                </div>
                <span className="font-mono-num shrink-0 text-[11px] font-bold text-emerald-400">
                  {computeTurfMetrics(f.polygon).areaHa} ga
                </span>
              </button>
            );
          })}
        </div>

        {/* Crop Selector */}
        <div className="mt-3">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Ekin turi (ROI avtomatik yangilanadi)
          </label>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            {(Object.keys(ONESOIL_CROPS) as OneSoilCrop[]).map((c) => (
              <button
                key={c}
                onClick={() => setCrop(c)}
                className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                  crop === c
                    ? "border-emerald-500 bg-emerald-500/20 text-emerald-300"
                    : "border-white/10 text-slate-400 hover:text-white"
                }`}
              >
                {ONESOIL_CROPS[c].label}
              </button>
            ))}
          </div>
        </div>

        {/* Live Economic ROI Engine (UZS + USD) */}
        <div className="mt-4 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              Jonli Iqtisodiy Tejam (ROI)
            </span>
            <span className="font-mono-num text-[10px] text-slate-300">
              Namlik: {soilMoisturePct}% • ET₀: {et0_7d_mm}mm
            </span>
          </div>

          <p className="font-mono-num mt-1.5 text-xl font-black text-emerald-400">
            {(roi.totalSavedUzs / 1_000_000).toFixed(1)} mln so‘m
          </p>
          <p className="font-mono-num text-[11px] text-emerald-200/80">
            Umumiy sof samara: <b>${roi.totalSavedUsd.toLocaleString()}</b> ({turfMetrics.areaHa} ga)
          </p>

          <div className="mt-3 space-y-2 border-t border-emerald-500/20 pt-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-300">Tejalgan suv:</span>
              <span className="font-mono-num font-bold text-sky-400">
                {roi.savedWaterM3.toLocaleString()} m³ ({(roi.savedWaterUzs / 1_000_000).toFixed(1)} mln)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">Tejalgan o‘g‘it:</span>
              <span className="font-mono-num font-bold text-emerald-400">
                {roi.savedFertKg.toLocaleString()} kg ({(roi.savedFertUzs / 1_000_000).toFixed(1)} mln)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">Tejalgan dizel:</span>
              <span className="font-mono-num font-bold text-amber-400">
                {roi.savedDieselL.toLocaleString()} L ({(roi.savedDieselUzs / 1_000_000).toFixed(1)} mln)
              </span>
            </div>
          </div>
        </div>

        {/* 3-Zone OneSoil VRA Summary (Zona A / B / C) */}
        <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-white">VRA Zonalar (A / B / C)</span>
            <button
              onClick={() => setActiveLayer("vra")}
              className="font-semibold text-emerald-400 hover:underline"
            >
              Xaritada ko‘rish
            </button>
          </div>
          <div className="mt-2 space-y-1.5 text-[11px]">
            {zones.map((z) => (
              <div key={z.code} className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: z.color }} />
                  <b>{z.code}</b> ({z.deltaLabel})
                </span>
                <span className="font-mono-num font-bold text-white">
                  {z.rateKgHa} kg/ga • {z.areaHa} ga
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* DEM Water Flow Quick Info */}
        {waterFlow && (
          <div className="mt-3 rounded-2xl border border-sky-500/30 bg-sky-500/10 p-3 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sky-400">Suv Oqimi (Copernicus DEM)</span>
              <button
                onClick={() => setActiveLayer("waterflow")}
                className="font-semibold text-sky-300 hover:underline"
              >
                Oqimni yoqish
              </button>
            </div>
            <p className="mt-1 text-slate-200">
              {waterFlow.maxElevationM} m → {waterFlow.minElevationM} m • <b>{waterFlow.dominantDirectionUz}</b>
            </p>
            <p className="mt-0.5 text-[10px] text-rose-300">
              Qizil pin: Suv to‘planish xavfi / Ariqni to‘sish tavsiya etiladi
            </p>
          </div>
        )}

        {/* 1-Click PDF & GeoJSON Exports */}
        <div className="mt-3 grid grid-cols-2 gap-2 pt-1">
          <button
            onClick={handleExportPdf}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2 text-[11px] font-bold text-white hover:bg-emerald-500 hover:text-slate-950"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>PDF Xulosa</span>
          </button>
          <button
            onClick={exportGeoJson}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2 text-[11px] font-bold text-white hover:bg-emerald-500 hover:text-slate-950"
          >
            <Download className="h-3.5 w-3.5" />
            <span>GeoJSON</span>
          </button>
        </div>
      </section>

      {/* 3. Right 80% Full-Bleed Interactive Satellite Map Canvas */}
      <main className="relative flex-1">
        <OneSoilWorkspaceMap
          polygon={polygon}
          activeLayer={activeLayer}
          onChangeLayer={setActiveLayer}
          drawMode={drawMode}
          onAddVertex={(pt) => setPolygon((prev) => [...prev, pt])}
          soilMoisturePct={soilMoisturePct}
          waterFlow={waterFlow}
          fitNonce={fitNonce}
          onSelectDemoField={selectField}
        />
      </main>
    </div>
  );
}
