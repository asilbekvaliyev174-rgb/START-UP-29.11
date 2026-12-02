"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  Download,
  Layers,
  MapPin,
  PenTool,
  RefreshCw,
  Satellite,
  Trash2,
  Undo2,
  Upload,
} from "lucide-react";
import {
  buildIsoxmlTaskdata,
  computeGeodesicAreaHa,
  computePerimeterMeters,
  CROP_PROFILES,
  runFullParcelGeoAnalytics,
  UZBEKISTAN_PRESETS,
  type CropId,
  type ParcelAnalysisResult,
  type SpectralIndex,
} from "@/lib/geoAnalytics";
import { analyzeRealWaterFlowDem, type WaterFlowAnalysis } from "@/lib/waterFlowDem";

const SatelliteMapCanvas = dynamic(() => import("@/components/SatelliteMapCanvas"), {
  ssr: false,
  loading: () => <div className="skeleton-shimmer h-[500px] w-full rounded-2xl" />,
});

const HistoricalNdviChart = dynamic(() => import("@/components/HistoricalNdviChart"), {
  ssr: false,
  loading: () => <div className="skeleton-shimmer h-64 w-full rounded-xl" />,
});

const GATEWAY_URL = process.env.NEXT_PUBLIC_AI_CORE_URL || "";

const INDEX_TABS: { id: SpectralIndex; label: string; desc: string }[] = [
  { id: "waterflow", label: "Suv Oqimi (DEM + Kanal)", desc: "Jonli oqim va isrof" },
  { id: "ndvi", label: "NDVI", desc: "Biomassa va sog‘lomlik" },
  { id: "ndwi", label: "NDWI", desc: "Namlik va suv stressi" },
  { id: "ndre", label: "NDRE", desc: "Xlorofill va azot (N)" },
  { id: "savi", label: "SAVI", desc: "Sho‘rlangan tuproq" },
  { id: "evi", label: "EVI", desc: "Zich vegetatsiya" },
  { id: "vra", label: "VRA Zonalar", desc: "O‘g‘itlash xaritasi" },
  { id: "rgb", label: "RGB 0.3m", desc: "Tabiiy rang" },
];

function extractPolygonRing(geojson: unknown): [number, number][] | null {
  const g = geojson as Record<string, unknown>;
  if (!g) return null;
  if (g.type === "FeatureCollection" && Array.isArray(g.features) && g.features.length > 0) {
    return extractPolygonRing(g.features[0]);
  }
  if (g.type === "Feature" && g.geometry) {
    return extractPolygonRing(g.geometry);
  }
  if (g.type === "Polygon" && Array.isArray(g.coordinates) && Array.isArray(g.coordinates[0])) {
    return (g.coordinates[0] as number[][]).map((c) => [Number(c[0]), Number(c[1])]);
  }
  if (
    g.type === "MultiPolygon" &&
    Array.isArray(g.coordinates) &&
    Array.isArray(g.coordinates[0]) &&
    Array.isArray((g.coordinates[0] as unknown[])[0])
  ) {
    return ((g.coordinates[0] as number[][][])[0]).map((c) => [Number(c[0]), Number(c[1])]);
  }
  return null;
}

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function SatelliteGeoAnalyticsPage() {
  const [presetId, setPresetId] = useState<string>(UZBEKISTAN_PRESETS[0].id);
  const [cadastreId, setCadastreId] = useState<string>(UZBEKISTAN_PRESETS[0].cadastreId);
  const [polygon, setPolygon] = useState<[number, number][]>(UZBEKISTAN_PRESETS[0].polygon);
  const [crop, setCrop] = useState<CropId>(UZBEKISTAN_PRESETS[0].crop);
  const [baseNRate, setBaseNRate] = useState<number>(CROP_PROFILES[UZBEKISTAN_PRESETS[0].crop].defaultNRateKgHa);
  const [zoneCount, setZoneCount] = useState<3 | 5>(5);
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [activeLayer, setActiveLayer] = useState<SpectralIndex>("waterflow");
  const [drawMode, setDrawMode] = useState<boolean>(false);
  const [fitNonce, setFitNonce] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [result, setResult] = useState<ParcelAnalysisResult | null>(null);
  const [waterFlow, setWaterFlow] = useState<WaterFlowAnalysis | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const liveAreaHa = computeGeodesicAreaHa(polygon);
  const livePerimeterM = computePerimeterMeters(polygon);

  const runAnalysis = useCallback(
    async (polyToUse: [number, number][], cropToUse: CropId, rateToUse: number, zonesToUse: 3 | 5, yearToUse: number) => {
      if (polyToUse.length < 3) return;
      setLoading(true);
      try {
        const area = computeGeodesicAreaHa(polyToUse);
        const [res, wf] = await Promise.all([
          runFullParcelGeoAnalytics({
            polygon: polyToUse,
            crop: cropToUse,
            baseNRateKgHa: rateToUse,
            zoneCount: zonesToUse,
            selectedYear: yearToUse,
            gatewayUrl: GATEWAY_URL || undefined,
          }),
          analyzeRealWaterFlowDem(polyToUse, area),
        ]);
        setResult(res);
        setWaterFlow(wf);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!drawMode && polygon.length >= 3) {
      runAnalysis(polygon, crop, baseNRate, zoneCount, selectedYear);
    }
  }, [polygon, crop, baseNRate, zoneCount, selectedYear, drawMode, runAnalysis]);

  function handleSelectPreset(id: string) {
    const p = UZBEKISTAN_PRESETS.find((x) => x.id === id);
    if (!p) return;
    setPresetId(p.id);
    setCadastreId(p.cadastreId);
    setPolygon(p.polygon);
    setCrop(p.crop);
    setBaseNRate(CROP_PROFILES[p.crop].defaultNRateKgHa);
    setDrawMode(false);
    setUploadError(null);
    setFitNonce((n) => n + 1);
  }

  function handleStartDraw() {
    if (!drawMode) {
      setPolygon([]);
      setDrawMode(true);
    } else {
      setDrawMode(false);
      if (polygon.length >= 3) setFitNonce((n) => n + 1);
    }
  }

  function handleAddVertex(coord: [number, number]) {
    setPolygon((prev) => [...prev, coord]);
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      let ring: [number, number][] | null = null;
      if (file.name.toLowerCase().endsWith(".zip")) {
        const shpModule = await import("shpjs");
        const shp = shpModule.default || shpModule;
        const buf = await file.arrayBuffer();
        const parsed = await shp(buf);
        ring = extractPolygonRing(Array.isArray(parsed) ? parsed[0] : parsed);
      } else {
        const text = await file.text();
        ring = extractPolygonRing(JSON.parse(text));
      }
      if (!ring || ring.length < 3) {
        setUploadError("Faylda yaroqli Polygon (GeoJSON yoki .zip Shapefile) topilmadi.");
        return;
      }
      setCadastreId(`UPLOAD-${file.name.replace(/\.[^.]+$/, "").toUpperCase().slice(0, 18)}`);
      setPolygon(ring);
      setDrawMode(false);
      setFitNonce((n) => n + 1);
    } catch {
      setUploadError("Faylni o‘qishda xatolik: .geojson, .json yoki .zip (Shapefile) yuklang.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function exportGeoJson() {
    if (!result) return;
    triggerDownload(
      `TERRA_MIND_VRA_${cadastreId.replace(/:/g, "_")}.geojson`,
      JSON.stringify(result.gridFeatureCollection, null, 2),
      "application/geo+json"
    );
  }

  function exportIsoxml() {
    if (!result) return;
    const xml = buildIsoxmlTaskdata(cadastreId, crop, result.areaHa, result.zones);
    triggerDownload(`TASKDATA_${cadastreId.replace(/:/g, "_")}.xml`, xml, "application/xml");
  }

  function exportCsv() {
    if (!result) return;
    const header = "Zona,Tavsif,Maydon_ga,Ulush_pct,NDVI,NDRE,NDWI,VRA_kg_ga,Jami_kg";
    const rows = result.zones.map(
      (z) =>
        `${z.zone},"${z.label}",${z.areaHa},${z.areaPct},${z.meanNdvi},${z.meanNdre},${z.meanNdwi},${z.vraRateKgHa},${z.totalKg}`
    );
    triggerDownload(`VRA_HISOBOT_${cadastreId.replace(/:/g, "_")}.csv`, [header, ...rows].join("\n"), "text/csv");
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-500">
            <Satellite className="h-3.5 w-3.5" />
            <span>2-BOSQICH • CLIMATE FIELDVIEW & ONESOIL 1:1 ANALOGI</span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight">
            Sun’iy Yo‘ldosh Geo-Analitikasi & VRA Boshqaruv Markazi
          </h1>
          <p className="mt-1 text-xs opacity-70">
            ESA Sentinel-2 L2A STAC • 5 ta spektral indeks (NDVI, NDWI, NDRE, SAVI, EVI) • Zonal VRA • 4 yillik tarix
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".geojson,.json,.zip"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="surface-card inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition hover:border-emerald-500/60"
          >
            <Upload className="h-3.5 w-3.5 text-emerald-500" />
            <span>GeoJSON / Shapefile (.zip)</span>
          </button>

          <button
            onClick={handleStartDraw}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              drawMode
                ? "bg-amber-500 text-amber-950"
                : "surface-card hover:border-emerald-500/60"
            }`}
          >
            <PenTool className="h-3.5 w-3.5" />
            <span>{drawMode ? `Yakunlash (${polygon.length} nuqta)` : "Kontur chizish"}</span>
          </button>

          {drawMode && polygon.length > 0 && (
            <>
              <button
                onClick={() => setPolygon((p) => p.slice(0, -1))}
                className="surface-card inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold"
                title="Oxirgi nuqtani o‘chirish"
              >
                <Undo2 className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setPolygon([])}
                className="surface-card inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-rose-500"
                title="Tozalash"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          <button
            onClick={() => runAnalysis(polygon, crop, baseNRate, zoneCount, selectedYear)}
            disabled={loading || polygon.length < 3}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition disabled:opacity-50"
            style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-ink)" }}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>{loading ? "Sentinel-2 yuklanmoqda..." : "Jonli Tahlil"}</span>
          </button>
        </div>
      </div>

      {uploadError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-400">
          {uploadError}
        </div>
      )}

      {/* Region Presets + Live Telemetry Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {UZBEKISTAN_PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => handleSelectPreset(p.id)}
              className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                presetId === p.id
                  ? "border-emerald-500 bg-emerald-500/15 text-emerald-500"
                  : "opacity-75 hover:opacity-100"
              }`}
              style={{ borderColor: presetId === p.id ? undefined : "var(--border-hairline)" }}
            >
              <MapPin className="h-3 w-3" />
              <span>{p.name}</span>
            </button>
          ))}
        </div>

        <div className="font-mono-num flex flex-wrap items-center gap-3 text-xs opacity-80">
          <span>Kadastr: <b>{cadastreId}</b></span>
          <span>•</span>
          <span>Maydon: <b className="text-emerald-500">{liveAreaHa} ga</b></span>
          <span>•</span>
          <span>Perimetr: <b>{livePerimeterM.toLocaleString()} m</b></span>
        </div>
      </div>

      {/* Spectral Layer Switcher + Year Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <Layers className="mr-1 h-4 w-4 text-emerald-500" />
          {INDEX_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveLayer(tab.id)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                activeLayer === tab.id
                  ? "border-emerald-500 bg-emerald-500 text-emerald-950"
                  : "surface-card opacity-85 hover:opacity-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <span className="opacity-65">Yil:</span>
          {[2023, 2024, 2025, 2026].map((yr) => (
            <button
              key={yr}
              onClick={() => setSelectedYear(yr)}
              className={`font-mono-num rounded-lg border px-2.5 py-1 font-semibold transition ${
                selectedYear === yr
                  ? "border-emerald-500 bg-emerald-500/15 text-emerald-500"
                  : "opacity-70 hover:opacity-100"
              }`}
              style={{ borderColor: selectedYear === yr ? undefined : "var(--border-hairline)" }}
            >
              {yr}
            </button>
          ))}
        </div>
      </div>

      {/* Main GIS Map + Side Live Inspector */}
      <section className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <SatelliteMapCanvas
            polygon={polygon}
            drawMode={drawMode}
            activeLayer={activeLayer}
            gridFeatureCollection={result?.gridFeatureCollection ?? null}
            waterFlow={waterFlow}
            onAddVertex={handleAddVertex}
            fitNonce={fitNonce}
          />

          {/* Live ESA Sentinel-2 STAC Scene Metadata Bar */}
          <div className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
              <span className="font-semibold">
                {result?.latestScene
                  ? `Jonli ESA Sentinel-2: ${result.latestScene.id}`
                  : "ESA Sentinel-2 L2A STAC sinxronizatsiyasi"}
              </span>
            </div>
            <div className="font-mono-num flex flex-wrap gap-3 opacity-80">
              {result?.latestScene && (
                <>
                  <span>Sana: <b>{result.latestScene.date}</b></span>
                  <span>Bulut: <b>{result.latestScene.cloudCover}%</b></span>
                  <span>Katalog (4 yil): <b>{result.historicalScenesCount} ta tasvir</b></span>
                </>
              )}
              {result && (
                <span>
                  ET₀ (7 kun): <b>{result.weather.et0_7d_mm} mm</b> • Namlik: <b>{result.weather.soilMoisturePct}%</b>
                </span>
              )}
            </div>
          </div>

          {/* Live Copernicus 30m DEM Water Flow & Physical Loss Accounting Card */}
          {waterFlow && (
            <div className="surface-card rounded-2xl border-sky-500/30 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-sky-400">
                    Jonli Suv Oqimi Yo‘nalishi va Isrof Auditi (Copernicus 30m DEM + OSM Kanallar)
                  </h3>
                  <p className="mt-0.5 text-[11px] opacity-75">
                    Balandlik: <b>{waterFlow.maxElevationM} m → {waterFlow.minElevationM} m</b> (farq: <b>{waterFlow.elevationDropM} m</b>, qiyalik: <b>{waterFlow.avgSlopePct}%</b>) • Oqim: <b className="text-sky-400">{waterFlow.dominantDirectionUz}</b>
                  </p>
                </div>
                <span className="font-mono-num rounded-lg bg-sky-500/15 px-2.5 py-1 text-[11px] font-bold text-sky-400">
                  {waterFlow.canalsCount} ta kanal/ariq • Xaritada yashil/sariq/qizil nuqtalarni bosing
                </span>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-4">
                <div className="rounded-xl border p-3" style={{ borderColor: "var(--border-hairline)" }}>
                  <p className="text-[10px] opacity-65">An’anaviy Egatlash (1 sikl)</p>
                  <p className="font-mono-num mt-1 text-base font-extrabold">
                    {waterFlow.waterFate.furrowTotalM3.toLocaleString()} m³
                  </p>
                  <p className="font-mono-num text-[10px] text-rose-400">
                    Oqova isrof: -{waterFlow.waterFate.furrowRunoffWasteM3.toLocaleString()} m³
                  </p>
                </div>
                <div className="rounded-xl border p-3" style={{ borderColor: "var(--border-hairline)" }}>
                  <p className="text-[10px] opacity-65">Ariq/Kanal Shimilishi</p>
                  <p className="font-mono-num mt-1 text-base font-extrabold text-amber-500">
                    -{waterFlow.waterFate.furrowSeepageWasteM3.toLocaleString()} m³
                  </p>
                  <p className="text-[10px] opacity-65">Ildizga yetmay yo‘qoladi</p>
                </div>
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3">
                  <p className="text-[10px] opacity-75">TERRA-MIND AI + Tomchilatish</p>
                  <p className="font-mono-num mt-1 text-base font-extrabold text-emerald-500">
                    {waterFlow.waterFate.aiTotalM3.toLocaleString()} m³
                  </p>
                  <p className="font-mono-num text-[10px] text-emerald-400">
                    Foydali ildiz suvi: 91%
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3">
                  <p className="text-[10px] opacity-75">Haqiqiy Suv & Nasos Tejami</p>
                  <p className="font-mono-num mt-1 text-base font-extrabold text-emerald-500">
                    -{waterFlow.waterFate.savedWaterPct}% ({waterFlow.waterFate.savedWaterM3.toLocaleString()} m³)
                  </p>
                  <p className="font-mono-num text-[10px] text-emerald-400">
                    Nasos elektr tejami: ${waterFlow.waterFate.savedPumpUsd.toLocaleString()} / sikl
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Panel: 5 Spectral Indices KPIs */}
        <div className="space-y-3">
          <div className="surface-card rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">Ko‘p Spektrli Indekslar ({selectedYear})</h2>
              {result && (
                <span className="font-mono-num rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-500">
                  Stress: {result.anomaliesPct}%
                </span>
              )}
            </div>
            <div className="mt-3 space-y-2.5">
              {[
                { key: "ndvi", name: "NDVI (Biomassa)", val: result?.means.ndvi, hint: "0.60+ optimal vegetatsiya" },
                { key: "ndwi", name: "NDWI (Suv stressi)", val: result?.means.ndwi, hint: "<0.10 suv tanqisligi xavfi" },
                { key: "ndre", name: "NDRE (Azot / Xlorofill)", val: result?.means.ndre, hint: "<0.30 azotli o‘g‘it zarur" },
                { key: "savi", name: "SAVI (Sho‘rlanish)", val: result?.means.savi, hint: "L=0.5 tuproq fonini ajratadi" },
                { key: "evi", name: "EVI (Zich qoplam)", val: result?.means.evi, hint: "Yuqori biomassada to‘yinmaydi" },
              ].map((item) => (
                <button
                  key={item.key}
                  onClick={() => setActiveLayer(item.key as SpectralIndex)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                    activeLayer === item.key ? "border-emerald-500 bg-emerald-500/10" : "hover:border-emerald-500/40"
                  }`}
                  style={{ borderColor: activeLayer === item.key ? undefined : "var(--border-hairline)" }}
                >
                  <div>
                    <p className="text-xs font-bold">{item.name}</p>
                    <p className="text-[11px] opacity-65">{item.hint}</p>
                  </div>
                  <span className="font-mono-num text-lg font-extrabold text-emerald-500">
                    {item.val != null ? item.val.toFixed(3) : "—"}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Crop & VRA Quick Config */}
          <div className="surface-card space-y-3 rounded-2xl p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider opacity-75">
              VRA O‘g‘itlash Sozlamalari (OneSoil 1:1)
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] opacity-70">Ekin turi</label>
                <select
                  value={crop}
                  onChange={(e) => {
                    const c = e.target.value as CropId;
                    setCrop(c);
                    setBaseNRate(CROP_PROFILES[c].defaultNRateKgHa);
                  }}
                  className="mt-1 w-full rounded-lg border bg-transparent px-2.5 py-1.5 text-xs font-semibold"
                  style={{ borderColor: "var(--border-hairline)" }}
                >
                  {(Object.keys(CROP_PROFILES) as CropId[]).map((c) => (
                    <option key={c} value={c} className="bg-slate-900 text-white">
                      {CROP_PROFILES[c].name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] opacity-70">Zonalar soni</label>
                <div className="mt-1 grid grid-cols-2 gap-1">
                  {([3, 5] as const).map((z) => (
                    <button
                      key={z}
                      onClick={() => {
                        setZoneCount(z);
                        setActiveLayer("vra");
                      }}
                      className={`rounded-lg border py-1.5 text-xs font-bold ${
                        zoneCount === z ? "border-emerald-500 bg-emerald-500 text-emerald-950" : "opacity-75"
                      }`}
                      style={{ borderColor: zoneCount === z ? undefined : "var(--border-hairline)" }}
                    >
                      {z} Zona
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px]">
                <span className="opacity-70">{CROP_PROFILES[crop].fertilizerName} bazasi:</span>
                <span className="font-mono-num font-bold text-emerald-500">{baseNRate} kg/ga</span>
              </div>
              <input
                type="range"
                min={60}
                max={340}
                step={10}
                value={baseNRate}
                onChange={(e) => setBaseNRate(Number(e.target.value))}
                className="mt-1.5 w-full accent-emerald-500"
              />
            </div>

            {result && (
              <div className="grid grid-cols-3 gap-2 rounded-xl bg-emerald-500/10 p-3 text-center">
                <div>
                  <p className="text-[10px] opacity-75">O‘g‘it tejash</p>
                  <p className="font-mono-num text-sm font-extrabold text-emerald-500">
                    {result.vraSavingsPct}%
                  </p>
                </div>
                <div>
                  <p className="text-[10px] opacity-75">Tejalgan hajm</p>
                  <p className="font-mono-num text-sm font-extrabold">{result.vraSavedKg.toLocaleString()} kg</p>
                </div>
                <div>
                  <p className="text-[10px] opacity-75">Iqtisodiy foyda</p>
                  <p className="font-mono-num text-sm font-extrabold text-emerald-500">
                    ${result.vraSavedUsd.toLocaleString()}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Management Zones Table + VRA Exports */}
      {result && (
        <section className="surface-card rounded-2xl p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold">
                Zonali Differensiallash (Management Zones) va VRA O‘g‘itlash Jadvali
              </h2>
              <p className="text-xs opacity-70">
                Xaritadagi istalgan pikselni bosing yoki tayyor VRA retseptini texnikaga (John Deere / Claas) yuklab oling
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={exportIsoxml}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-emerald-950"
              >
                <Download className="h-3.5 w-3.5" />
                <span>ISOXML (TASKDATA.XML)</span>
              </button>
              <button
                onClick={exportGeoJson}
                className="surface-card inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
              >
                <Download className="h-3.5 w-3.5 text-emerald-500" />
                <span>GeoJSON</span>
              </button>
              <button
                onClick={exportCsv}
                className="surface-card inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
              >
                <Download className="h-3.5 w-3.5 text-emerald-500" />
                <span>CSV Hisobot</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b opacity-70" style={{ borderColor: "var(--border-hairline)" }}>
                <tr>
                  <th className="py-2.5 pr-4">Zona</th>
                  <th className="py-2.5 pr-4">Maydon</th>
                  <th className="py-2.5 pr-4">NDVI</th>
                  <th className="py-2.5 pr-4">NDRE (Azot)</th>
                  <th className="py-2.5 pr-4">VRA Me’yori</th>
                  <th className="py-2.5 pr-4">Jami O‘g‘it</th>
                  <th className="py-2.5">Agronomik Tavsiya</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: "var(--border-hairline)" }}>
                {result.zones.map((z) => (
                  <tr key={z.zone} className="hover:bg-emerald-500/5">
                    <td className="py-3 pr-4 font-semibold">
                      <span
                        className="mr-2 inline-block h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: z.color }}
                      />
                      {z.label}
                    </td>
                    <td className="font-mono-num py-3 pr-4">
                      {z.areaHa} ga <span className="opacity-60">({z.areaPct}%)</span>
                    </td>
                    <td className="font-mono-num py-3 pr-4 font-bold">{z.meanNdvi.toFixed(3)}</td>
                    <td className="font-mono-num py-3 pr-4">{z.meanNdre.toFixed(3)}</td>
                    <td className="font-mono-num py-3 pr-4 font-bold text-emerald-500">{z.vraRateKgHa} kg/ga</td>
                    <td className="font-mono-num py-3 pr-4">{z.totalKg.toLocaleString()} kg</td>
                    <td className="py-3 opacity-85">{z.recommendation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 4-Year Historical Comparison (2023-2026) */}
      {result && (
        <section className="surface-card rounded-2xl p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold">
                Tarixiy Vegetatsiya Dinamikasi (2023 – 2026 Solishtirish)
              </h2>
              <p className="text-xs opacity-70">
                Oxirgi 4 yilning mavsumiy egri chizig‘i • Yuqoridagi yil tugmalari orqali xaritani ham yillar bo‘yicha solishtiring
              </p>
            </div>
            <span
              className={`font-mono-num rounded-lg px-3 py-1 text-xs font-bold ${
                result.yoyDeltaPct >= 0
                  ? "bg-emerald-500/15 text-emerald-500"
                  : "bg-rose-500/15 text-rose-500"
              }`}
            >
              2026 vs 2025: {result.yoyDeltaPct >= 0 ? "+" : ""}
              {result.yoyDeltaPct}%
            </span>
          </div>
          <HistoricalNdviChart data={result.historicalSeries} indexLabel={activeLayer.toUpperCase()} />
        </section>
      )}
    </main>
  );
}
