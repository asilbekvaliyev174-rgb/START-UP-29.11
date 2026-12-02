"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import {
  BookOpen,
  Download,
  Fuel,
  Route,
  Send,
  Sparkles,
  TrendingUp,
  Truck,
} from "lucide-react";
import {
  computeYieldPrediction,
  optimizeFleetCuopt,
  runLocalCitedRag,
  YIELD_PROFILES,
  type YieldCropId,
} from "@/lib/yieldRagCuopt";

const FleetRouteMap = dynamic(() => import("@/components/FleetRouteMap"), {
  ssr: false,
  loading: () => <div className="skeleton-shimmer h-[360px] w-full rounded-2xl" />,
});

const SAMPLE_QUESTIONS = [
  "Joriy NDVI va suv ta’minoti bo‘yicha hosilni +5 s/ga oshirish uchun nima qilay?",
  "Tuproq sho‘rlanishi (EC) yuqori dalada bonitetni qanday tiklash mumkin?",
  "Kuzgi bug‘doyda boshoqlash oldidan azotli oziqlantirish me’yori qancha?",
];

export default function YieldRagLogisticsPage() {
  // 1. Yield Prediction state
  const [crop, setCrop] = useState<YieldCropId>("cotton");
  const [areaHa, setAreaHa] = useState<number>(150);
  const [peakNdvi, setPeakNdvi] = useState<number>(0.74);
  const [peakEvi, setPeakEvi] = useState<number>(0.58);
  const [gdd, setGdd] = useState<number>(1780);
  const [waterRatio, setWaterRatio] = useState<number>(0.91);
  const [bonitet, setBonitet] = useState<number>(68);
  const [soilEc, setSoilEc] = useState<number>(2.8);

  // 2. Cited RAG state
  const [question, setQuestion] = useState<string>(SAMPLE_QUESTIONS[0]);
  const [ragResult, setRagResult] = useState(() =>
    runLocalCitedRag(SAMPLE_QUESTIONS[0], {
      crop: "cotton",
      peakNdvi: 0.74,
      gdd: 1780,
      waterRatio: 0.91,
      bonitet: 68,
      soilEc: 2.8,
    })
  );

  // 3. cuOpt Fleet Logistics state
  const [vehicleCount, setVehicleCount] = useState<number>(3);
  const [fuelLPerKm, setFuelLPerKm] = useState<number>(0.45);
  const [dieselPrice, setDieselPrice] = useState<number>(1.18);

  const yieldPred = computeYieldPrediction({
    crop,
    areaHa,
    peakNdvi,
    peakEvi,
    gdd,
    waterRatio,
    bonitet,
    soilEc,
  });

  const fleet = optimizeFleetCuopt({
    vehicleCount,
    fuelLPerKm,
    dieselPriceUsd: dieselPrice,
  });

  function handleAskRag(q?: string) {
    const queryText = q ?? question;
    setQuestion(queryText);
    setRagResult(
      runLocalCitedRag(queryText, {
        crop,
        peakNdvi,
        gdd,
        waterRatio,
        bonitet,
        soilEc,
      })
    );
  }

  function exportFleetScheduleCsv() {
    const header = "Texnika,Marshrut_Ketma_Ketligi,Maydon_ga,Masofa_km,Yoqilgi_L,Vaqt_soat";
    const rows = fleet.routes.map(
      (r) =>
        `"${r.name}","${r.stops.map((s) => s.name).join(" -> ")}",${r.totalAreaHa},${r.distanceKm},${r.fuelLiters},${r.travelHours}`
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `CUOPT_MARSHRUT_GRAFIGI_${vehicleCount}x.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-500">
            <TrendingUp className="h-3.5 w-3.5" />
            <span>5-BOSQICH • INDIGO AG + NVIDIA NEMO RETRIEVER + NVIDIA CUOPT 1:1</span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight">
            AI Hosildorlik Prognozi, Ilmiy RAG Agronom va Texnika Logistikasi
          </h1>
          <p className="mt-1 text-xs opacity-70">
            FAO-33 Stewart + GDD + NDVI/EVI + Bonitet modeli • Manbali QXV/FAO RAG • Geodezik 2-opt cuOpt VRP marshrutizatsiyasi
          </p>
        </div>
      </div>

      {/* SECTION 1: AI YIELD PREDICTION ENGINE (INDIGO AG 1:1) */}
      <section className="surface-card space-y-5 rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">
              1. AI Hosildorlik Prognozi (Indigo Ag 1:1 • Aniqlik: {yieldPred.accuracyPct}%)
            </h2>
            <p className="text-xs opacity-70">
              NDVI/EVI, faol haroratlar yig‘indisi (GDD), suv ta’minoti (ETa/ETc) va tuproq boniteti bo‘yicha real hisob
            </p>
          </div>
          <select
            value={crop}
            onChange={(e) => {
              const c = e.target.value as YieldCropId;
              setCrop(c);
              setGdd(YIELD_PROFILES[c].optimalGdd - 60);
            }}
            className="rounded-xl border bg-transparent px-3 py-2 text-xs font-bold"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            {(Object.keys(YIELD_PROFILES) as YieldCropId[]).map((id) => (
              <option key={id} value={id} className="bg-slate-900 text-white">
                {YIELD_PROFILES[id].name}
              </option>
            ))}
          </select>
        </div>

        {/* Sliders */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Dala maydoni", val: `${areaHa} ga`, min: 20, max: 600, step: 10, num: areaHa, set: setAreaHa },
            { label: "Pik NDVI", val: peakNdvi.toFixed(2), min: 0.3, max: 0.9, step: 0.02, num: peakNdvi, set: setPeakNdvi },
            { label: "Pik EVI", val: peakEvi.toFixed(2), min: 0.2, max: 0.8, step: 0.02, num: peakEvi, set: setPeakEvi },
            { label: "Faol harorat (GDD)", val: `${gdd}°C·kun`, min: 1100, max: 2400, step: 30, num: gdd, set: setGdd },
            {
              label: "Suv ta’minoti (ETa/ETc)",
              val: `${Math.round(waterRatio * 100)}%`,
              min: 0.55,
              max: 1.0,
              step: 0.02,
              num: waterRatio,
              set: setWaterRatio,
            },
            { label: "Tuproq boniteti", val: `${bonitet} ball`, min: 35, max: 95, step: 1, num: bonitet, set: setBonitet },
            { label: "Tuproq sho‘rlanishi (EC)", val: `${soilEc.toFixed(1)} dS/m`, min: 1.0, max: 8.0, step: 0.2, num: soilEc, set: setSoilEc },
          ].map((ctl) => (
            <div key={ctl.label}>
              <div className="flex justify-between text-[11px]">
                <span className="opacity-70">{ctl.label}</span>
                <span className="font-mono-num font-bold text-emerald-500">{ctl.val}</span>
              </div>
              <input
                type="range"
                min={ctl.min}
                max={ctl.max}
                step={ctl.step}
                value={ctl.num}
                onChange={(e) => ctl.set(Number(e.target.value))}
                className="mt-1.5 w-full accent-emerald-500"
              />
            </div>
          ))}
        </div>

        {/* Yield KPI Output + Factor Bars */}
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="grid gap-3 sm:grid-cols-3 lg:col-span-7">
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4">
              <p className="text-[11px] opacity-75">Kutilayotgan Hosildorlik</p>
              <p className="font-mono-num mt-1.5 text-2xl font-extrabold text-emerald-500">
                {yieldPred.yieldQHa} s/ga
              </p>
              <p className="font-mono-num mt-0.5 text-[11px] opacity-75">
                95% ishonch: ±{yieldPred.ciQHa} s/ga
              </p>
            </div>
            <div className="rounded-xl border p-4" style={{ borderColor: "var(--border-hairline)" }}>
              <p className="text-[11px] opacity-75">Yalpi Hosil Hajmi</p>
              <p className="font-mono-num mt-1.5 text-2xl font-extrabold">
                {yieldPred.totalTons.toLocaleString()} t
              </p>
              <p className="mt-0.5 text-[11px] opacity-70">{areaHa} ga umumiy prognoz</p>
            </div>
            <div className="rounded-xl border p-4" style={{ borderColor: "var(--border-hairline)" }}>
              <p className="text-[11px] opacity-75">Kutilayotgan Yalpi Tushum</p>
              <p className="font-mono-num mt-1.5 text-2xl font-extrabold text-emerald-500">
                ${yieldPred.revenueUsd.toLocaleString()}
              </p>
              <p className="font-mono-num mt-0.5 text-[11px] opacity-70">
                ${yieldPred.profile.priceUsdTon}/t bozor narxi
              </p>
            </div>
          </div>

          <div className="space-y-2 rounded-xl border p-4 lg:col-span-5" style={{ borderColor: "var(--border-hairline)" }}>
            <p className="text-xs font-bold">Hosildorlik Omillari Ulushi (%)</p>
            {yieldPred.factors.map((f) => (
              <div key={f.label} className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="opacity-75">{f.label}</span>
                  <span className="font-mono-num font-bold">{f.score}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-700/40">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${Math.min(100, f.score)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 2: CITED AI AGRONOMIST (NVIDIA NEMO RETRIEVER RAG) */}
      <section className="surface-card space-y-4 rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold">
              2. Ilmiy Asoslangan AI Agronom (NVIDIA NeMo Retriever RAG)
            </h2>
            <p className="text-xs opacity-70">
              Yuqoridagi joriy dala indekslaringizni (NDVI={peakNdvi}, GDD={gdd}, Suv={Math.round(waterRatio * 100)}%, EC={soilEc}) avtomatik o‘qib, QXV/FAO/ICBA manbalariga tayangan reja tuzadi
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-500">
            <BookOpen className="h-3.5 w-3.5" />
            <span>Manbali RAG • 0% Gallyutsinatsiya</span>
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {SAMPLE_QUESTIONS.map((sq) => (
            <button
              key={sq}
              onClick={() => handleAskRag(sq)}
              className="rounded-lg border px-2.5 py-1 text-[11px] opacity-80 transition hover:border-emerald-500 hover:opacity-100"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              {sq}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAskRag()}
            placeholder="Dala bo‘yicha agrotexnik savolingizni yozing..."
            className="w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-xs outline-none focus:border-emerald-500"
            style={{ borderColor: "var(--border-hairline)" }}
          />
          <button
            onClick={() => handleAskRag()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold"
            style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-ink)" }}
          >
            <Send className="h-3.5 w-3.5" />
            <span>Tahlil Qilish</span>
          </button>
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-xs lg:col-span-6">
            <div className="flex items-center gap-1.5 font-bold text-emerald-500">
              <Sparkles className="h-4 w-4" />
              <span>Dala Kontekstiga Mos Harakatlar Rejasi</span>
            </div>
            <p className="mt-2 font-medium opacity-90">{ragResult.summary}</p>
            <ul className="mt-2.5 list-disc space-y-1.5 pl-4 opacity-90">
              {ragResult.actions.map((a, i) => (
                <li key={i}>{a}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5 lg:col-span-6">
            <p className="text-xs font-bold opacity-80">Topilgan Ilmiy Manbalar (NeMo Retriever Citations):</p>
            {ragResult.citations.map((c) => (
              <div
                key={c.id}
                className="rounded-xl border p-3 text-xs"
                style={{ borderColor: "var(--border-hairline)" }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-num font-bold text-emerald-500">[{c.id}]</span>
                  <span className="text-[11px] opacity-70">{c.source}</span>
                </div>
                <p className="mt-1 opacity-85">{c.content}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3: FLEET & HARVEST LOGISTICS OPTIMIZER (JOHN DEERE + NVIDIA CUOPT) */}
      <section className="surface-card space-y-5 rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">
              3. Texnika va Hosil Tashish Logistikasi (John Deere Ops + NVIDIA cuOpt VRP)
            </h2>
            <p className="text-xs opacity-70">
              8 ta klaster dalasi (715 ga) va markaziy elevator orasida minimal yoqilg‘i va minimal vaqtli optimal marshrutlar
            </p>
          </div>
          <button
            onClick={exportFleetScheduleCsv}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-emerald-950"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Marshrut Grafigi (CSV)</span>
          </button>
        </div>

        {/* Fleet Controls + Savings KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <div className="flex justify-between text-[11px]">
              <span className="opacity-70">Kombayn / Yuk mashinasi:</span>
              <span className="font-mono-num font-bold text-emerald-500">{vehicleCount} ta</span>
            </div>
            <input
              type="range"
              min={1}
              max={4}
              value={vehicleCount}
              onChange={(e) => setVehicleCount(Number(e.target.value))}
              className="mt-2 w-full accent-emerald-500"
            />
          </div>

          <div>
            <div className="flex justify-between text-[11px]">
              <span className="opacity-70">Dizel sarfi (L/km):</span>
              <span className="font-mono-num font-bold">{fuelLPerKm.toFixed(2)} L/km</span>
            </div>
            <input
              type="range"
              min={0.25}
              max={0.85}
              step={0.05}
              value={fuelLPerKm}
              onChange={(e) => setFuelLPerKm(Number(e.target.value))}
              className="mt-2 w-full accent-emerald-500"
            />
          </div>

          <div className="rounded-xl bg-emerald-500/10 p-3">
            <div className="flex items-center gap-1 text-[10px] opacity-75">
              <Route className="h-3.5 w-3.5 text-emerald-500" />
              <span>Masofa Tejalishi</span>
            </div>
            <p className="font-mono-num mt-1 text-lg font-extrabold text-emerald-500">
              -{fleet.savedPct}% ({fleet.savedKm} km)
            </p>
            <p className="font-mono-num text-[10px] opacity-70">
              {fleet.baselineKm} → {fleet.optimizedKm} km
            </p>
          </div>

          <div className="rounded-xl bg-emerald-500/10 p-3">
            <div className="flex items-center gap-1 text-[10px] opacity-75">
              <Fuel className="h-3.5 w-3.5 text-amber-500" />
              <span>Yoqilg‘i Tejalishi</span>
            </div>
            <p className="font-mono-num mt-1 text-lg font-extrabold text-emerald-500">
              {fleet.savedFuelL} L (${fleet.savedUsd})
            </p>
            <p className="text-[10px] opacity-70">Har bir yig‘im-terim siklida</p>
          </div>

          <div className="rounded-xl bg-emerald-500/10 p-3">
            <div className="flex items-center gap-1 text-[10px] opacity-75">
              <Truck className="h-3.5 w-3.5 text-sky-400" />
              <span>Tejalgan Vaqt</span>
            </div>
            <p className="font-mono-num mt-1 text-lg font-extrabold">
              {fleet.savedHours} soat
            </p>
            <p className="text-[10px] opacity-70">2-opt Geodezik VRP</p>
          </div>
        </div>

        {/* Map + Per-Vehicle Route Cards */}
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <FleetRouteMap routes={fleet.routes} />
          </div>
          <div className="space-y-3 lg:col-span-5">
            {fleet.routes.map((r) => (
              <div
                key={r.vehicleId}
                className="rounded-xl border p-3.5 text-xs"
                style={{ borderColor: "var(--border-hairline)" }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold">
                    <span className="inline-block h-3 w-3 rounded-full" style={{ backgroundColor: r.color }} />
                    <span>{r.name}</span>
                  </div>
                  <span className="font-mono-num font-bold text-emerald-500">
                    {r.distanceKm} km • {r.fuelLiters} L
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] opacity-80">
                  <b>Ketma-ketlik:</b> Baza → {r.stops.map((s) => s.name).join(" → ")} → Baza
                </p>
                <p className="font-mono-num mt-1 text-[11px] opacity-65">
                  Qamrov: {r.totalAreaHa} ga • Harakat vaqti: {r.travelHours} soat
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
