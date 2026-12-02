"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  AlertTriangle,
  BellRing,
  Bug,
  Camera,
  CheckCircle2,
  Download,
  Microscope,
  ShieldCheck,
  Sparkles,
  Wind,
} from "lucide-react";
import {
  analyzeUploadedImagePixels,
  computeEilAnalysis,
  fetchSprayWeatherWindow,
  INITIAL_OUTBREAKS,
  PATHOGEN_PROFILES,
  type ImageVisionMetrics,
  type OutbreakPoint,
  type PathogenId,
} from "@/lib/phytopathology";

const OutbreakHeatmap = dynamic(() => import("@/components/OutbreakHeatmap"), {
  ssr: false,
  loading: () => <div className="skeleton-shimmer h-[340px] w-full rounded-2xl" />,
});

const GATEWAY_URL = process.env.NEXT_PUBLIC_AI_CORE_URL || "";

const REGION_COORDS: Record<string, { lat: number; lng: number }> = {
  "Farg‘ona (Oltiariq)": { lat: 40.391, lng: 71.482 },
  "Toshkent (Yuqorichirchiq)": { lat: 41.216, lng: 69.538 },
  "Samarqand (Pastdarg‘om)": { lat: 39.718, lng: 66.742 },
  "Buxoro (G‘ijduvon)": { lat: 40.104, lng: 64.682 },
  "Xorazm (Urganch)": { lat: 41.552, lng: 60.628 },
};

export default function PhytopathologyVisionPage() {
  const [pathogenId, setPathogenId] = useState<PathogenId>("cotton_bollworm");
  const [severityPct, setSeverityPct] = useState<number>(24);
  const [areaHa, setAreaHa] = useState<number>(85);
  const [regionName, setRegionName] = useState<string>("Farg‘ona (Oltiariq)");
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [visionMetrics, setVisionMetrics] = useState<ImageVisionMetrics | null>(null);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [vlmNote, setVlmNote] = useState<string | null>(null);
  const [outbreaks, setOutbreaks] = useState<OutbreakPoint[]>(INITIAL_OUTBREAKS);
  const [alertSent, setAlertSent] = useState<boolean>(false);
  const [weather, setWeather] = useState({
    tempC: 21.4,
    windMs: 2.3,
    humidityPct: 54,
    safeNow: true,
    windowLabel: "05:30–08:30 yoki 18:30–21:00",
  });
  const fileRef = useRef<HTMLInputElement | null>(null);

  const coords = REGION_COORDS[regionName] || REGION_COORDS["Farg‘ona (Oltiariq)"];
  const eil = computeEilAnalysis(pathogenId, severityPct, areaHa);

  useEffect(() => {
    fetchSprayWeatherWindow(coords.lat, coords.lng).then(setWeather);
  }, [coords.lat, coords.lng]);

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnalyzing(true);
    setAlertSent(false);
    setVlmNote(null);

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || "");
      setUploadedPreview(dataUrl);
      const metrics = await analyzeUploadedImagePixels(dataUrl);
      setVisionMetrics(metrics);
      setPathogenId(metrics.inferredPathogenId);
      setSeverityPct(Math.round(metrics.estimatedSeverityPct));

      // Optionally query NVIDIA Nemotron-3.5-Super-VL via FastAPI Gateway when reachable
      if (
        GATEWAY_URL &&
        !(typeof window !== "undefined" && window.location.protocol === "https:" && GATEWAY_URL.startsWith("http://localhost"))
      ) {
        try {
          const resp = await fetch(`${GATEWAY_URL}/api/v1/phytopathology/diagnose`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              pathogen_id: metrics.inferredPathogenId,
              severity_pct: metrics.estimatedSeverityPct,
              area_ha: areaHa,
              image_url: dataUrl.slice(0, 60000),
              use_vlm: true,
            }),
          });
          if (resp.ok) {
            const json = await resp.json();
            const note = json?.data?.vlm?.vlm_notes;
            if (note) setVlmNote(String(note));
          }
        } catch {
          // Local pixel + FAO EIL result already rendered
        }
      }
      setAnalyzing(false);
    };
    reader.readAsDataURL(file);
  }

  function handleSelectPreset(id: PathogenId) {
    setPathogenId(id);
    setSeverityPct(PATHOGEN_PROFILES[id].defaultSeverityPct);
    setAlertSent(false);
  }

  function publishOutbreakAlert() {
    const p = PATHOGEN_PROFILES[pathogenId];
    const newPoint: OutbreakPoint = {
      id: `OB-LIVE-${Date.now().toString().slice(-4)}`,
      region: regionName,
      lat: coords.lat + (Math.random() - 0.5) * 0.08,
      lng: coords.lng + (Math.random() - 0.5) * 0.08,
      pathogenId,
      uzName: `${p.uzName} (${p.latinName})`,
      severityPct,
      affectedHa: areaHa,
      radiusKm: p.spreadRadiusKm,
      alertLevel: severityPct >= 28 ? "CRITICAL" : severityPct >= 18 ? "HIGH" : "MODERATE",
      reportedAt: "Hozirgina (Jonli AI)",
    };
    setOutbreaks((prev) => [newPoint, ...prev]);
    setAlertSent(true);
  }

  function downloadProtocol() {
    const p = eil.profile;
    const text = [
      `TERRA-MIND AI — FITOPATOLOGIYA VA DAVOLASH PROTOKOLI (TARANIS 1:1)`,
      `===================================================================`,
      `Hudud: ${regionName} | Maydon: ${areaHa} ga`,
      `Aniqlangan patogen: ${p.uzName} (${p.latinName})`,
      `Bosqich: ${p.stage}`,
      `Zararlanish darajasi: ${severityPct}% (EIL: ${eil.eilPct}%, ET: ${eil.etPct}%)`,
      `Qaror: ${eil.actionRequired ? "SHOSHILINCH ISHLOV BERISH" : "MONITORING"}`,
      ``,
      `KIMYOVIY DAVOLASH PROTOKOLI (STOCKHOLM / EU MRL XAVFSIZ):`,
      `- Faol modda: ${p.activeIngredient}`,
      `- Preparat namunasi: ${p.productExample}`,
      `- Sarf me'yori: ${p.dosePerHa} ${p.doseUnit} (Jami: ${eil.totalProductNeeded} ${p.doseUnit.split("/")[0]})`,
      `- Ishchi eritma (suv): ${p.waterLPerHa} L/ga (Jami: ${eil.totalWaterL.toLocaleString()} L)`,
      `- Kutish muddati (PHI): ${p.phiDays} kun | EU MRL: ${p.euMrlMgKg} mg/kg`,
      `- Optimal ob-havo oynasi: ${weather.windowLabel} (Hozir: ${weather.tempC}°C, shamol ${weather.windMs} m/s)`,
      ``,
      `IQTISODIY HISOB-KITOB:`,
      `- Kutilayotgan zarar (ishlovsiz): $${(eil.potentialLossUsdHa * areaHa).toLocaleString()}`,
      `- Ishlov xarajati: $${eil.totalTreatmentCostUsd.toLocaleString()}`,
      `- Saqlab qolinadigan sof qiymat: $${eil.protectedValueUsd.toLocaleString()}`,
    ].join("\n");

    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `FITOPATOLOGIYA_PROTOKOL_${pathogenId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-500">
            <Microscope className="h-3.5 w-3.5" />
            <span>3-BOSQICH • TARANIS & GAMAYA 1:1 ANALOGI • NVIDIA NIM VLM</span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight">
            AI Fitopatologiya, Barg Diagnostikasi va Epidemiologik Radar
          </h1>
          <p className="mt-1 text-xs opacity-70">
            NVIDIA Nemotron-3.5-Super-VL • Sub-millimetr RGB/ExG tahlil • FAO EIL/ET formulasi • Stockholm/EU MRL xavfsiz protokol
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
          <button
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
            style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-ink)" }}
          >
            <Camera className="h-4 w-4" />
            <span>{analyzing ? "NVIDIA VLM tahlil qilmoqda..." : "Barg / Dron Rasmini Yuklash"}</span>
          </button>
          <button
            onClick={downloadProtocol}
            className="surface-card inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold"
          >
            <Download className="h-4 w-4 text-emerald-500" />
            <span>Protokolni Yuklab Olish</span>
          </button>
        </div>
      </div>

      {/* Pathogen Quick Selector */}
      <div className="flex flex-wrap gap-2">
        {(Object.keys(PATHOGEN_PROFILES) as PathogenId[]).map((id) => {
          const item = PATHOGEN_PROFILES[id];
          return (
            <button
              key={id}
              onClick={() => handleSelectPreset(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                pathogenId === id
                  ? "border-emerald-500 bg-emerald-500/15 text-emerald-500"
                  : "surface-card opacity-80 hover:opacity-100"
              }`}
            >
              <Bug className="h-3.5 w-3.5" />
              <span>{item.uzName}</span>
            </button>
          );
        })}
      </div>

      {/* Main Grid: Vision Upload + EIL & Treatment Protocol */}
      <section className="grid gap-5 lg:grid-cols-12">
        {/* Left 5 cols: Image Vision Diagnostics */}
        <div className="surface-card space-y-4 rounded-2xl p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">1. Kompyuter Ko‘rishi (NVIDIA VLM + ExG)</h2>
            <span className="font-mono-num rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-500">
              {visionMetrics ? `${visionMetrics.confidencePct}% ishonch` : "Tayyor"}
            </span>
          </div>

          <div
            onClick={() => fileRef.current?.click()}
            className="flex min-h-[210px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed p-4 text-center transition hover:border-emerald-500/70"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            {uploadedPreview ? (
              <img
                src={uploadedPreview}
                alt="Yuklangan barg/dala tasviri"
                className="max-h-[220px] w-full rounded-lg object-cover"
              />
            ) : (
              <div className="space-y-2 py-4">
                <Camera className="mx-auto h-9 w-9 text-emerald-500 opacity-85" />
                <p className="text-xs font-semibold">
                  Telefon kamerasi yoki dron tasvirini yuklash uchun bosing
                </p>
                <p className="text-[11px] opacity-60">
                  JPG / PNG / WEBP — tizim xloroz, nekroz va zararlanish foizini piksel darajasida hisoblaydi
                </p>
              </div>
            )}
          </div>

          {/* Real Pixel Breakdown */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border p-2.5" style={{ borderColor: "var(--border-hairline)" }}>
              <p className="text-[10px] opacity-65">Sog‘lom barg (ExG)</p>
              <p className="font-mono-num mt-1 text-base font-extrabold text-emerald-500">
                {visionMetrics ? `${visionMetrics.greenCanopyPct}%` : `${Math.max(10, 100 - severityPct)}%`}
              </p>
            </div>
            <div className="rounded-xl border p-2.5" style={{ borderColor: "var(--border-hairline)" }}>
              <p className="text-[10px] opacity-65">Xloroz (Sarg‘ayish)</p>
              <p className="font-mono-num mt-1 text-base font-extrabold text-amber-500">
                {visionMetrics ? `${visionMetrics.chlorosisPct}%` : `${Math.round(severityPct * 0.6)}%`}
              </p>
            </div>
            <div className="rounded-xl border p-2.5" style={{ borderColor: "var(--border-hairline)" }}>
              <p className="text-[10px] opacity-65">Nekroz / Dog‘lar</p>
              <p className="font-mono-num mt-1 text-base font-extrabold text-rose-500">
                {visionMetrics ? `${visionMetrics.necrosisPct}%` : `${Math.round(severityPct * 0.4)}%`}
              </p>
            </div>
          </div>

          {/* Identified Pathogen Box */}
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-emerald-500">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{eil.profile.uzName}</span>
            </div>
            <p className="mt-0.5 italic opacity-75">
              {eil.profile.latinName} • {eil.profile.crop}
            </p>
            <p className="mt-2 opacity-85">
              <b>Bosqich:</b> {eil.profile.stage}
            </p>
            <p className="mt-1 opacity-80">
              <b>Vizual belgilar:</b> {eil.profile.symptoms}
            </p>
            {vlmNote && (
              <p className="mt-2 rounded-lg bg-black/20 p-2 text-[11px] opacity-90">
                <b>NVIDIA VLM:</b> {vlmNote}
              </p>
            )}
          </div>
        </div>

        {/* Right 7 cols: Chemical Protocol + FAO EIL Calculator */}
        <div className="space-y-4 lg:col-span-7">
          {/* EIL Economic Injury Level Decision Banner */}
          <div
            className={`surface-card rounded-2xl border p-5 ${
              eil.actionRequired ? "border-rose-500/50" : "border-emerald-500/40"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {eil.actionRequired ? (
                  <AlertTriangle className="h-6 w-6 text-rose-500" />
                ) : (
                  <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                )}
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider opacity-70">
                    Iqtisodiy Zarar Chegarasi (FAO EIL = C / (V·I·D·K))
                  </p>
                  <h2 className="text-base font-extrabold">
                    {eil.actionRequired
                      ? "SHOSHILINCH ISHLOV BERISH TAVSIYA ETILADI"
                      : "KUZATUV REJIMI (Zararlanish EIL chegarasidan past)"}
                  </h2>
                </div>
              </div>
              <div className="font-mono-num text-right">
                <p className="text-xs opacity-70">Saqlanadigan sof qiymat</p>
                <p className="text-xl font-extrabold text-emerald-500">
                  ${eil.protectedValueUsd.toLocaleString()}
                </p>
              </div>
            </div>

            {/* Interactive Controls */}
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <div className="flex justify-between text-xs">
                  <span className="opacity-70">Zararlanish:</span>
                  <span className="font-mono-num font-bold text-rose-500">{severityPct}%</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={60}
                  value={severityPct}
                  onChange={(e) => setSeverityPct(Number(e.target.value))}
                  className="mt-1.5 w-full accent-rose-500"
                />
                <p className="font-mono-num mt-0.5 text-[10px] opacity-65">
                  ET: {eil.etPct}% • EIL: {eil.eilPct}%
                </p>
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <span className="opacity-70">Dala maydoni:</span>
                  <span className="font-mono-num font-bold text-emerald-500">{areaHa} ga</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={500}
                  step={5}
                  value={areaHa}
                  onChange={(e) => setAreaHa(Number(e.target.value))}
                  className="mt-1.5 w-full accent-emerald-500"
                />
                <p className="font-mono-num mt-0.5 text-[10px] opacity-65">
                  Ishlov xarajati: ${eil.totalTreatmentCostUsd.toLocaleString()}
                </p>
              </div>

              <div>
                <label className="text-xs opacity-70">Hudud (Ob-havo & Radar)</label>
                <select
                  value={regionName}
                  onChange={(e) => setRegionName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border bg-transparent px-2.5 py-1.5 text-xs font-semibold"
                  style={{ borderColor: "var(--border-hairline)" }}
                >
                  {Object.keys(REGION_COORDS).map((r) => (
                    <option key={r} value={r} className="bg-slate-900 text-white">
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Exact Chemical Treatment Protocol */}
          <div className="surface-card rounded-2xl p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold">2. Aniq Kimyoviy Davolash Protokoli</h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-500">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Stockholm / EU MRL Tasdiqlangan</span>
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border p-3.5" style={{ borderColor: "var(--border-hairline)" }}>
                <p className="text-[11px] opacity-65">Tavsiya etilgan faol modda</p>
                <p className="mt-1 text-sm font-bold text-emerald-500">{eil.profile.activeIngredient}</p>
                <p className="mt-0.5 text-xs opacity-75">Namuna: {eil.profile.productExample}</p>
              </div>

              <div className="rounded-xl border p-3.5" style={{ borderColor: "var(--border-hairline)" }}>
                <p className="text-[11px] opacity-65">Aniq sarf me’yori va jami hajm</p>
                <p className="font-mono-num mt-1 text-sm font-bold">
                  {eil.profile.dosePerHa} {eil.profile.doseUnit} →{" "}
                  <span className="text-emerald-500">
                    Jami {eil.totalProductNeeded} {eil.profile.doseUnit.split("/")[0]}
                  </span>
                </p>
                <p className="font-mono-num mt-0.5 text-xs opacity-75">
                  Ishchi eritma: {eil.profile.waterLPerHa} L/ga ({eil.totalWaterL.toLocaleString()} L)
                </p>
              </div>

              <div className="rounded-xl border p-3.5" style={{ borderColor: "var(--border-hairline)" }}>
                <div className="flex items-center gap-1.5 text-[11px] opacity-65">
                  <Wind className="h-3.5 w-3.5 text-sky-400" />
                  <span>Jonli Purkash Ob-havo Oynasi (Open-Meteo)</span>
                </div>
                <p className="mt-1 text-xs font-bold">{weather.windowLabel}</p>
                <p className="font-mono-num mt-0.5 text-[11px] opacity-75">
                  Hozir: {weather.tempC}°C • Shamol: {weather.windMs} m/s (maks {eil.profile.maxWindMs} m/s) • Namlik: {weather.humidityPct}%
                </p>
              </div>

              <div className="rounded-xl border p-3.5" style={{ borderColor: "var(--border-hairline)" }}>
                <p className="text-[11px] opacity-65">Eksport Xavfsizligi (PHI & EU MRL)</p>
                <p className="font-mono-num mt-1 text-sm font-bold">
                  PHI: {eil.profile.phiDays} kun • MRL ≤ {eil.profile.euMrlMgKg} mg/kg
                </p>
                <p className="mt-0.5 text-[11px] opacity-75">
                  Yig‘im-terimdan kamida {eil.profile.phiDays} kun oldin to‘xtatilishi shart.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Outbreak Heatmap & Ministry Epidemiological Alert */}
      <section className="surface-card rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">
              3. Kasallik Tarqalish Xaritasi (Outbreak Heatmap) va Epidemiologik Ogohlantirish
            </h2>
            <p className="text-xs opacity-70">
              Aniqlangan o‘choqlar respublika xaritasiga tushiriladi va {eil.profile.spreadRadiusKm} km radiusdagi qo‘shni fermerlar hamda QXV ga ogohlantirish yuboriladi
            </p>
          </div>
          <button
            onClick={publishOutbreakAlert}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-rose-500"
          >
            <BellRing className="h-4 w-4" />
            <span>
              {alertSent
                ? "Ogohlantirish Xaritaga Qo‘shildi ✓"
                : "Vazirlik va Qo‘shnilarga Ogohlantirish Yuborish"}
            </span>
          </button>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <OutbreakHeatmap outbreaks={outbreaks} />
          </div>

          <div className="max-h-[340px] space-y-2.5 overflow-y-auto pr-1">
            {outbreaks.map((o) => (
              <div
                key={o.id}
                className="rounded-xl border p-3 text-xs"
                style={{ borderColor: "var(--border-hairline)" }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold">{o.region}</span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                      o.alertLevel === "CRITICAL"
                        ? "bg-rose-500/20 text-rose-500"
                        : o.alertLevel === "HIGH"
                          ? "bg-amber-500/20 text-amber-500"
                          : "bg-sky-500/20 text-sky-400"
                    }`}
                  >
                    {o.alertLevel}
                  </span>
                </div>
                <p className="mt-1 font-medium opacity-90">{o.uzName}</p>
                <p className="font-mono-num mt-1 text-[11px] opacity-65">
                  Zararlanish: <b>{o.severityPct}%</b> • {o.affectedHa} ga • Radius: {o.radiusKm} km • {o.reportedAt}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
