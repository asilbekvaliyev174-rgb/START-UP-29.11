"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  Droplets,
  FileText,
  Landmark,
  Layers,
  LayoutDashboard,
  Microscope,
  Minus,
  Pause,
  PenTool,
  Play,
  Plus,
  Route,
  Ruler,
  Search,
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

type Lang = "uz" | "ru" | "en";

const COPY: Record<
  Lang,
  {
    searchPlaceholder: string;
    exportBtn: string;
    drawerTitle: string;
    roiTitle: string;
    waterSaved: string;
    fertSaved: string;
    dieselSaved: string;
    totalProfit: string;
    vraTitle: string;
    flowTitle: string;
    timelineLabel: string;
    drawStart: string;
    drawFinish: string;
    pdfLabel: string;
    geojsonLabel: string;
  }
> = {
  uz: {
    searchPlaceholder: "Dala yoki koordinata (40.51, 71.02)...",
    exportBtn: "PDF / Traktor fayli",
    drawerTitle: "AI Tahlil & Tejam",
    roiTitle: "Jonli Iqtisodiy Samara (ROI)",
    waterSaved: "Tejalgan suv",
    fertSaved: "Tejalgan o‘g‘it",
    dieselSaved: "Tejalgan dizel",
    totalProfit: "Umumiy sof foyda",
    vraTitle: "VRA O‘g‘itlash (A / B / C)",
    flowTitle: "Suv Oqimi (Copernicus DEM)",
    timelineLabel: "30 kunlik Sentinel-2 dinamikasi",
    drawStart: "Dala chizish",
    drawFinish: "Yakunlash",
    pdfLabel: "PDF Xulosa",
    geojsonLabel: "GeoJSON (Traktor)",
  },
  ru: {
    searchPlaceholder: "Поле или координаты (40.51, 71.02)...",
    exportBtn: "PDF / Файл трактора",
    drawerTitle: "AI Анализ и Экономия",
    roiTitle: "Живой Экономический Эффект (ROI)",
    waterSaved: "Экономия воды",
    fertSaved: "Экономия удобрений",
    dieselSaved: "Экономия дизеля",
    totalProfit: "Общая чистая выгода",
    vraTitle: "VRA Удобрения (A / B / C)",
    flowTitle: "Поток воды (Copernicus DEM)",
    timelineLabel: "Динамика Sentinel-2 за 30 дней",
    drawStart: "Нарисовать поле",
    drawFinish: "Завершить",
    pdfLabel: "PDF Отчет",
    geojsonLabel: "GeoJSON (Трактор)",
  },
  en: {
    searchPlaceholder: "Search field or lat, lon...",
    exportBtn: "PDF / Tractor File",
    drawerTitle: "AI Analytics & ROI",
    roiTitle: "Live Economic Savings (ROI)",
    waterSaved: "Water saved",
    fertSaved: "Fertilizer saved",
    dieselSaved: "Diesel saved",
    totalProfit: "Total net benefit",
    vraTitle: "VRA Zones (A / B / C)",
    flowTitle: "Water Flow (Copernicus DEM)",
    timelineLabel: "30-Day Sentinel-2 Timeline",
    drawStart: "Draw field",
    drawFinish: "Finish",
    pdfLabel: "PDF Report",
    geojsonLabel: "GeoJSON (Tractor)",
  },
};

const TIMELINE_DATES = [
  { offset: -30, label: "2 Noy", ndviDelta: "-0.12" },
  { offset: -25, label: "7 Noy", ndviDelta: "-0.09" },
  { offset: -20, label: "12 Noy", ndviDelta: "-0.07" },
  { offset: -15, label: "17 Noy", ndviDelta: "-0.05" },
  { offset: -10, label: "22 Noy", ndviDelta: "-0.03" },
  { offset: -5, label: "27 Noy", ndviDelta: "-0.01" },
  { offset: 0, label: "Bugun", ndviDelta: "Jonli" },
];

const LAYER_OPTIONS: { id: OneSoilLayer; label: string }[] = [
  { id: "ndvi", label: "NDVI" },
  { id: "ndre", label: "NDRE" },
  { id: "ndwi", label: "NDWI" },
  { id: "lst", label: "LST Thermal" },
  { id: "waterflow", label: "Suv Oqimi" },
  { id: "vra", label: "VRA" },
  { id: "ablines", label: "AB-Lines" },
  { id: "rgb", label: "RGB 0.3m" },
];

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

export default function MapFirstGlassWorkspace() {
  const [lang, setLang] = useState<Lang>("uz");
  const [fields, setFields] = useState<DemoFieldItem[]>(DEMO_FIELDS);
  const [activeFieldId, setActiveFieldId] = useState<string>(DEMO_FIELDS[0].id);
  const [polygon, setPolygon] = useState<[number, number][]>(DEMO_FIELDS[0].polygon);
  const [crop, setCrop] = useState<OneSoilCrop>(DEMO_FIELDS[0].crop);
  const [activeLayer, setActiveLayer] = useState<OneSoilLayer>("ndvi");
  const [drawMode, setDrawMode] = useState<boolean>(false);
  const [is3D, setIs3D] = useState<boolean>(false);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(true);
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const [searchQ, setSearchQ] = useState<string>("");
  const [searchFocus, setSearchFocus] = useState<boolean>(false);
  const [timelineIdx, setTimelineIdx] = useState<number>(TIMELINE_DATES.length - 1);
  const [playing, setPlaying] = useState<boolean>(false);
  const [zoomVal, setZoomVal] = useState<number>(14.8);
  const [fitNonce, setFitNonce] = useState<number>(1);
  const [zoomCommand, setZoomCommand] = useState<{ type: "in" | "out" | "close" | "fit"; nonce: number } | null>(null);
  const [soilMoisturePct, setSoilMoisturePct] = useState<number>(24.4);
  const [et0_7d_mm, setEt0_7d_mm] = useState<number>(30.2);
  const [waterFlow, setWaterFlow] = useState<WaterFlowAnalysis | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const t = COPY[lang];
  const activeField = fields.find((f) => f.id === activeFieldId) || fields[0];
  const turfMetrics = computeTurfMetrics(polygon);
  const abInfo = generateOptimalAbLines(polygon);
  const { zones, roi } = computeOneSoilVraAndRoi(turfMetrics.areaHa, crop, abInfo.linesCount);
  const currentTimeline = TIMELINE_DATES[timelineIdx];

  const runLivePhysics = useCallback(async (poly: [number, number][]) => {
    if (poly.length < 3) return;
    const m = computeTurfMetrics(poly);
    const [climate, wf] = await Promise.all([
      fetchLiveAgroClimate(m.centroid[1], m.centroid[0]),
      analyzeRealWaterFlowDem(poly, m.areaHa),
    ]);
    setSoilMoisturePct(climate.soilMoisturePct);
    setEt0_7d_mm(climate.et0_7d_mm);
    setWaterFlow(wf);
  }, []);

  useEffect(() => {
    if (!drawMode && polygon.length >= 3) {
      runLivePhysics(polygon);
    }
  }, [polygon, drawMode, runLivePhysics]);

  // Smooth 30-day timeline playback
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setTimelineIdx((prev) => (prev + 1) % TIMELINE_DATES.length);
    }, 900);
    return () => clearInterval(id);
  }, [playing]);

  function selectField(id: string) {
    const f = fields.find((x) => x.id === id);
    if (!f) return;
    setActiveFieldId(f.id);
    setPolygon(f.polygon);
    setCrop(f.crop);
    setDrawMode(false);
    setFitNonce((n) => n + 1);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parts = searchQ.split(/[,\s]+/).map(Number).filter((n) => !Number.isNaN(n));
    if (parts.length >= 2 && Math.abs(parts[0]) <= 90 && Math.abs(parts[1]) <= 180) {
      const [lat, lng] = parts;
      const d = 0.005;
      const poly: [number, number][] = [
        [lng - d, lat + d * 0.7],
        [lng + d, lat + d * 0.7],
        [lng + d, lat - d * 0.7],
        [lng - d, lat - d * 0.7],
        [lng - d, lat + d * 0.7],
      ];
      const id = `coord-${Date.now().toString().slice(-4)}`;
      setFields((prev) => [{ id, name: `Koordinata (${lat.toFixed(3)}, ${lng.toFixed(3)})`, region: "Qidiruv", crop, polygon: poly }, ...prev]);
      setActiveFieldId(id);
      setPolygon(poly);
      setFitNonce((n) => n + 1);
      setSearchQ("");
    }
  }

  function toggleDraw() {
    if (!drawMode) {
      setPolygon([]);
      setDrawMode(true);
    } else {
      setDrawMode(false);
      if (polygon.length >= 3) {
        const id = `custom-${Date.now().toString().slice(-4)}`;
        setFields((prev) => [{ id, name: `Mening dalam #${fields.length + 1}`, region: "Chizilgan kontur", crop, polygon }, ...prev]);
        setActiveFieldId(id);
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
        setFields((prev) => [{ id, name: file.name.replace(/\.[^.]+$/, ""), region: "Yuklangan", crop, polygon: ring }, ...prev]);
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
    setExportOpen(false);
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
        ? `${waterFlow.maxElevationM} m → ${waterFlow.minElevationM} m (${waterFlow.avgSlopePct}%, ${waterFlow.dominantDirectionUz})`
        : "Copernicus 30m DEM",
    });
    setExportOpen(false);
  }

  const filteredFields = fields.filter(
    (f) => f.name.toLowerCase().includes(searchQ.toLowerCase()) || f.region.toLowerCase().includes(searchQ.toLowerCase())
  );

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#09100e] text-slate-100">
      {/* 100% FULL-SCREEN INTERACTIVE SATELLITE MAP */}
      <div className="absolute inset-0">
        <OneSoilWorkspaceMap
          polygon={polygon}
          activeLayer={activeLayer}
          drawMode={drawMode}
          is3D={is3D}
          dayOffset={currentTimeline.offset}
          onAddVertex={(pt) => setPolygon((prev) => [...prev, pt])}
          soilMoisturePct={soilMoisturePct}
          waterFlow={waterFlow}
          fitNonce={fitNonce}
          zoomCommand={zoomCommand}
          onZoomChange={setZoomVal}
        />
      </div>

      {/* 1. FLOATING GLASSMORPHISM TOP BAR */}
      <header className="pointer-events-none absolute left-3 right-3 top-3 z-20 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-slate-950/75 px-3 py-2 shadow-2xl backdrop-blur-xl">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 pr-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500 text-xs font-black text-slate-950">
              TM
            </span>
            <div className="hidden sm:block">
              <p className="text-xs font-extrabold tracking-tight text-white">TERRA-MIND AI</p>
              <p className="text-[10px] text-emerald-400">Agro-GIS OS</p>
            </div>
          </Link>

          {/* Search Field / Coordinates */}
          <div className="relative w-52 sm:w-64">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5">
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <input
                value={searchQ}
                onFocus={() => setSearchFocus(true)}
                onBlur={() => setTimeout(() => setSearchFocus(false), 180)}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full bg-transparent text-xs text-white outline-none placeholder:text-slate-400"
              />
            </form>
            {searchFocus && (
              <div className="absolute left-0 right-0 top-10 z-30 overflow-hidden rounded-xl border border-white/15 bg-slate-950/95 p-1 text-xs shadow-2xl backdrop-blur-xl">
                {filteredFields.map((f) => (
                  <button
                    key={f.id}
                    onMouseDown={() => {
                      selectField(f.id);
                      setSearchQ("");
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-emerald-500/20"
                  >
                    <span className="truncate font-semibold">{f.name}</span>
                    <span className="font-mono-num ml-2 shrink-0 text-[10px] text-emerald-400">
                      {computeTurfMetrics(f.polygon).areaHa} ga
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Crop Selector Pills */}
          <select
            value={crop}
            onChange={(e) => setCrop(e.target.value as OneSoilCrop)}
            className="rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-white outline-none"
          >
            {(Object.keys(ONESOIL_CROPS) as OneSoilCrop[]).map((c) => (
              <option key={c} value={c} className="bg-slate-950 text-white">
                {ONESOIL_CROPS[c].label}
              </option>
            ))}
          </select>
        </div>

        {/* Right Top Bar: Lang Switcher + PDF/Tractor Export */}
        <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-950/75 px-2.5 py-2 shadow-2xl backdrop-blur-xl">
          <div className="flex rounded-xl border border-white/10 bg-white/5 p-0.5 text-[11px] font-bold">
            {(["uz", "ru", "en"] as Lang[]).map((l) => (
              <button
                key={l}
                onClick={() => setLang(l)}
                className={`rounded-lg px-2 py-1 uppercase transition ${
                  lang === l ? "bg-emerald-500 text-slate-950" : "text-slate-300 hover:text-white"
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          <div className="relative">
            <button
              onClick={() => setExportOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.exportBtn}</span>
            </button>
            {exportOpen && (
              <div className="absolute right-0 top-10 z-30 w-48 rounded-xl border border-white/15 bg-slate-950/95 p-1.5 text-xs shadow-2xl backdrop-blur-xl">
                <button
                  onClick={handleExportPdf}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-semibold hover:bg-emerald-500/20"
                >
                  <FileText className="h-3.5 w-3.5 text-emerald-400" />
                  <span>{t.pdfLabel}</span>
                </button>
                <button
                  onClick={exportGeoJson}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-semibold hover:bg-emerald-500/20"
                >
                  <Download className="h-3.5 w-3.5 text-sky-400" />
                  <span>{t.geojsonLabel}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 2. FLOATING LEFT COMPACT GIS TOOLBAR */}
      <aside className="absolute left-3 top-20 z-20 flex flex-col gap-1.5 rounded-2xl border border-white/15 bg-slate-950/75 p-1.5 shadow-2xl backdrop-blur-xl">
        <input
          ref={fileRef}
          type="file"
          accept=".geojson,.json,.zip"
          onChange={handleFileUpload}
          className="hidden"
        />

        <button
          onClick={toggleDraw}
          title={drawMode ? t.drawFinish : t.drawStart}
          className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
            drawMode ? "bg-amber-500 text-slate-950" : "text-slate-200 hover:bg-emerald-500/20 hover:text-emerald-400"
          }`}
        >
          <PenTool className="h-4 w-4" />
        </button>

        {drawMode && polygon.length > 0 && (
          <button
            onClick={() => setPolygon([])}
            title="Konturni tozalash"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-rose-400 hover:bg-rose-500/20"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}

        <button
          onClick={() => fileRef.current?.click()}
          title="GeoJSON / Shapefile (.zip)"
          className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-200 hover:bg-white/10"
        >
          <Upload className="h-4 w-4" />
        </button>

        <button
          onClick={() => setZoomCommand({ type: "close", nonce: Date.now() })}
          title="0.3m Ultra-HD Yaqinlashtirish & O‘lchash"
          className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-200 hover:bg-white/10"
        >
          <Ruler className="h-4 w-4" />
        </button>

        <button
          onClick={() => setActiveLayer((l) => (l === "waterflow" ? "ndvi" : "waterflow"))}
          title="Suv oqimi yo‘nalishi (DEM)"
          className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
            activeLayer === "waterflow" ? "bg-sky-500 text-slate-950" : "text-sky-400 hover:bg-sky-500/20"
          }`}
        >
          <Droplets className="h-4 w-4" />
        </button>

        <button
          onClick={() => setActiveLayer((l) => (l === "ablines" ? "ndvi" : "ablines"))}
          title="Traktor marshruti (AB-Lines)"
          className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
            activeLayer === "ablines" ? "bg-amber-400 text-slate-950" : "text-amber-400 hover:bg-amber-400/20"
          }`}
        >
          <Route className="h-4 w-4" />
        </button>

        <button
          onClick={() => setIs3D((v) => !v)}
          title="3D Rel’yef"
          className={`flex h-9 w-9 items-center justify-center rounded-xl text-[11px] font-black transition ${
            is3D ? "bg-emerald-500 text-slate-950" : "text-slate-200 hover:bg-white/10"
          }`}
        >
          3D
        </button>

        <div className="my-0.5 h-px bg-white/15" />

        {/* Zoom Controls */}
        <button
          onClick={() => setZoomCommand({ type: "in", nonce: Date.now() })}
          title="Yaqinlashtirish"
          className="flex h-8 w-9 items-center justify-center rounded-xl text-slate-200 hover:bg-white/10"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          onClick={() => setZoomCommand({ type: "out", nonce: Date.now() })}
          title="Uzoqlashtirish"
          className="flex h-8 w-9 items-center justify-center rounded-xl text-slate-200 hover:bg-white/10"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          onClick={() => setZoomCommand({ type: "fit", nonce: Date.now() })}
          title="Dalaga markazlash"
          className="flex h-8 w-9 items-center justify-center rounded-xl text-emerald-400 hover:bg-white/10"
        >
          <Compass className="h-4 w-4" />
        </button>

        <div className="my-0.5 h-px bg-white/15" />

        {/* Enterprise Module Quick Links */}
        <Link href="/phytopathology" title="AI Fitopatologiya (Taranis)" className="flex h-8 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-white">
          <Microscope className="h-4 w-4" />
        </Link>
        <Link href="/yield-logistics" title="Hosil & cuOpt Logistika" className="flex h-8 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-white">
          <Truck className="h-4 w-4" />
        </Link>
        <Link href="/ministry-demo" title="Vazirlik & Bank (B2G/B2F)" className="flex h-8 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-white">
          <Landmark className="h-4 w-4" />
        </Link>
        <Link href="/dashboard" title="Boshqaruv Markazi" className="flex h-8 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-white">
          <LayoutDashboard className="h-4 w-4" />
        </Link>
      </aside>

      {/* FLOATING LAYER PILLS (Top-Left beside Toolbar) */}
      <div className="absolute left-16 top-20 z-10 hidden items-center gap-1 rounded-2xl border border-white/15 bg-slate-950/75 p-1 shadow-xl backdrop-blur-xl md:flex">
        <Layers className="mx-1.5 h-3.5 w-3.5 text-emerald-400" />
        {LAYER_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            onClick={() => setActiveLayer(opt.id)}
            className={`rounded-xl px-2.5 py-1 text-[11px] font-bold transition ${
              activeLayer === opt.id ? "bg-emerald-500 text-slate-950" : "text-slate-200 hover:bg-white/10"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* 3. COLLAPSIBLE RIGHT FLOATING AI ANALYTICS & LIVE ROI DRAWER */}
      <div className="absolute bottom-20 right-3 top-20 z-20 flex items-start">
        <button
          onClick={() => setDrawerOpen((v) => !v)}
          title={drawerOpen ? "Panelni yig‘ish" : "AI Tahlil panelini ochish"}
          className="mt-3 flex h-9 w-7 items-center justify-center rounded-l-xl border border-r-0 border-white/15 bg-slate-950/80 text-emerald-400 shadow-lg backdrop-blur-xl hover:bg-emerald-500 hover:text-slate-950"
        >
          {drawerOpen ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>

        {drawerOpen && (
          <aside className="flex h-full w-[310px] flex-col overflow-y-auto rounded-2xl border border-white/15 bg-slate-950/80 p-4 shadow-2xl backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">{t.drawerTitle}</p>
                <h2 className="truncate text-sm font-extrabold text-white">{activeField.name}</h2>
              </div>
              <span className="font-mono-num rounded-lg bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-400">
                {turfMetrics.areaHa} ga
              </span>
            </div>
            <p className="font-mono-num mt-1 text-[11px] text-slate-400">
              Perimetr: {turfMetrics.perimeterM.toLocaleString()} m • Namlik: {soilMoisturePct}% • ET₀: {et0_7d_mm} mm
            </p>

            {/* Live ROI Card */}
            <div className="mt-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-3.5">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">{t.roiTitle}</p>
                <span className="font-mono-num rounded-md bg-emerald-500 px-1.5 py-0.5 text-[10px] font-black text-slate-950">
                  ROI +{roi.roiPct}%
                </span>
              </div>
              <p className="font-mono-num mt-1 text-xl font-black text-emerald-400">
                {(roi.totalSavedUzs / 1_000_000).toFixed(1)} mln so‘m
              </p>
              <p className="font-mono-num text-[11px] text-emerald-200/80">
                {t.totalProfit}: <b>${roi.totalSavedUsd.toLocaleString()}</b>
              </p>

              <div className="mt-2.5 space-y-1.5 border-t border-emerald-500/20 pt-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-300">{t.waterSaved}:</span>
                  <span className="font-mono-num font-bold text-sky-400">{roi.savedWaterM3.toLocaleString()} m³</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">{t.fertSaved}:</span>
                  <span className="font-mono-num font-bold text-emerald-400">{roi.savedFertKg.toLocaleString()} kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">{t.dieselSaved}:</span>
                  <span className="font-mono-num font-bold text-amber-400">{roi.savedDieselL.toLocaleString()} L</span>
                </div>
              </div>
            </div>

            {/* 3-Zone VRA A/B/C */}
            <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-white">{t.vraTitle}</span>
                <button onClick={() => setActiveLayer("vra")} className="text-emerald-400 hover:underline">
                  VRA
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
                      {z.rateKgHa} kg/ga
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* DEM Water Flow Summary */}
            {waterFlow && (
              <div className="mt-3 rounded-2xl border border-sky-500/30 bg-sky-500/10 p-3 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sky-400">{t.flowTitle}</span>
                  <button onClick={() => setActiveLayer("waterflow")} className="text-sky-300 hover:underline">
                    Ko‘rish
                  </button>
                </div>
                <p className="mt-1 text-slate-200">
                  {waterFlow.maxElevationM} m → {waterFlow.minElevationM} m • <b>{waterFlow.dominantDirectionUz}</b>
                </p>
                <p className="mt-1 rounded-lg bg-rose-500/20 px-2 py-1 text-[10px] font-semibold text-rose-200">
                  Ariqni qizil nuqtadan to‘sing — <b>{waterFlow.waterFate.savedWaterPct}% suv tejaladi</b>
                </p>
              </div>
            )}

            {/* Quick Field Switcher */}
            <div className="mt-3 space-y-1">
              {fields.slice(0, 4).map((f) => (
                <button
                  key={f.id}
                  onClick={() => selectField(f.id)}
                  className={`flex w-full items-center justify-between rounded-xl border px-2.5 py-1.5 text-left text-[11px] transition ${
                    f.id === activeFieldId
                      ? "border-emerald-500 bg-emerald-500/15 text-white"
                      : "border-white/10 text-slate-400 hover:text-white"
                  }`}
                >
                  <span className="truncate font-semibold">{f.name}</span>
                  <span className="font-mono-num text-emerald-400">{computeTurfMetrics(f.polygon).areaHa} ga</span>
                </button>
              ))}
            </div>
          </aside>
        )}
      </div>

      {/* 4. FLOATING BOTTOM 30-DAY SATELLITE TIMELINE SLIDER */}
      <footer className="absolute bottom-3 left-1/2 z-20 flex w-[92%] max-w-xl -translate-x-1/2 items-center gap-3 rounded-2xl border border-white/15 bg-slate-950/80 px-4 py-2.5 shadow-2xl backdrop-blur-xl">
        <button
          onClick={() => setPlaying((p) => !p)}
          title="30 kunlik animatsiya"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-slate-950 hover:bg-emerald-400"
        >
          {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        </button>

        <div className="flex-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-slate-200">{t.timelineLabel}</span>
            <span className="font-mono-num font-bold text-emerald-400">
              {currentTimeline.label} ({currentTimeline.ndviDelta}) • Z{zoomVal}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={TIMELINE_DATES.length - 1}
            step={1}
            value={timelineIdx}
            onChange={(e) => {
              setPlaying(false);
              setTimelineIdx(Number(e.target.value));
            }}
            className="mt-1 w-full accent-emerald-500"
          />
        </div>
      </footer>

      {drawMode && (
        <div className="pointer-events-none absolute left-1/2 top-20 z-30 -translate-x-1/2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-xl">
          Xaritaga bosib dala burchaklarini chizing ({polygon.length} nuqta) — yakunlash uchun chapdagi qalam tugmasini bosing
        </div>
      )}
    </div>
  );
}
