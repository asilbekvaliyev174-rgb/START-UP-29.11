"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  AlertTriangle,
  CloudLightning,
  Download,
  Droplets,
  Flame,
  Gauge,
  RefreshCw,
  ShieldCheck,
  Snowflake,
  Thermometer,
} from "lucide-react";
import {
  computeHydrologySimulation,
  DISTRICT_SIU_QUOTAS,
  fetchLive7DayClimate,
  HYDRO_REGIONS,
  IRRIGATION_METHODS,
  KC_MATRIX,
  STAGE_LABELS,
  type DailyClimateDay,
  type GrowthStageId,
  type HydroCropId,
  type IrrigationMethodId,
  type WeatherScenarioId,
} from "@/lib/hydrology";

const WaterBalanceChart = dynamic(() => import("@/components/WaterBalanceChart"), {
  ssr: false,
  loading: () => <div className="skeleton-shimmer h-64 w-full rounded-xl" />,
});

export default function HydrologyAndClimatePage() {
  const [regionId, setRegionId] = useState<string>(HYDRO_REGIONS[0].id);
  const [crop, setCrop] = useState<HydroCropId>("cotton");
  const [stage, setStage] = useState<GrowthStageId>("mid_season");
  const [method, setMethod] = useState<IrrigationMethodId>("drip");
  const [areaHa, setAreaHa] = useState<number>(120);
  const [ndwi, setNdwi] = useState<number>(0.12);
  const [soilEc, setSoilEc] = useState<number>(HYDRO_REGIONS[0].defaultEc);
  const [allocatedQuotaM3, setAllocatedQuotaM3] = useState<number>(48000);
  const [scenario, setScenario] = useState<WeatherScenarioId>("live");
  const [loading, setLoading] = useState<boolean>(false);
  const [days, setDays] = useState<DailyClimateDay[]>([]);

  const region = HYDRO_REGIONS.find((r) => r.id === regionId) || HYDRO_REGIONS[0];

  async function loadClimate(lat: number, lng: number) {
    setLoading(true);
    try {
      const data = await fetchLive7DayClimate(lat, lng);
      setDays(data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadClimate(region.lat, region.lng);
  }, [region.lat, region.lng]);

  const sim = computeHydrologySimulation({
    days: days.length
      ? days
      : [
          {
            date: "2026-12-01",
            label: "Bugun",
            tempMaxC: 25,
            tempMinC: 11,
            precipMm: 0,
            et0Mm: 4.8,
            windMaxMs: 3.5,
            humidityPct: 45,
            soilTemp6cmC: 17.5,
            soilMoisturePct: 23.4,
          },
        ],
    crop,
    stage,
    method,
    areaHa,
    ndwi,
    soilEc,
    allocatedQuotaM3,
    scenario,
  });

  function exportScheduleCsv() {
    const header = "Sana,T_min_C,T_max_C,Tuproq_C,Namlik_pct,ET0_mm,ETc_mm,Yogin_mm,Norma_m3_ga,Jami_m3";
    const rows = sim.schedule.map(
      (r) =>
        `${r.date},${r.tempMinC},${r.tempMaxC},${r.soilTemp6cmC},${r.soilMoisturePct},${r.et0Mm},${r.etcMm},${r.precipMm},${r.grossM3Ha},${r.parcelTotalM3}`
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `SUGORISH_JADVALI_${region.id}_${crop}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/40 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-400">
            <Droplets className="h-3.5 w-3.5" />
            <span>4-BOSQICH • CROPX & NVIDIA EARTH2STUDIO 1:1 ANALOGI</span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight">
            Aqlli Sug‘orish (FAO-56 ETc), Tuproq Fizikasi va 72-Soatlik Iqlim Qalqoni
          </h1>
          <p className="mt-1 text-xs opacity-70">
            Penman-Monteith ETc = Kc·ET₀ • Sentinel-2 NDWI • Sho‘r yuvish (EC) • Sovuq urishi / Garmsel ogohlantirishi • SIU Suv Kvotalari
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => loadClimate(region.lat, region.lng)}
            disabled={loading}
            className="surface-card inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-sky-400 ${loading ? "animate-spin" : ""}`} />
            <span>{loading ? "Yangilanmoqda..." : "Jonli Prognozni Yangilash"}</span>
          </button>
          <button
            onClick={exportScheduleCsv}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
            style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-ink)" }}
          >
            <Download className="h-3.5 w-3.5" />
            <span>7-Kunlik Jadval (CSV)</span>
          </button>
        </div>
      </div>

      {/* Interactive Hydrology Parameters */}
      <section className="surface-card grid gap-4 rounded-2xl p-5 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="text-[11px] opacity-70">Hudud (Koordinata)</label>
          <select
            value={regionId}
            onChange={(e) => {
              const r = HYDRO_REGIONS.find((x) => x.id === e.target.value);
              setRegionId(e.target.value);
              if (r) setSoilEc(r.defaultEc);
            }}
            className="mt-1 w-full rounded-lg border bg-transparent px-2.5 py-2 text-xs font-semibold"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            {HYDRO_REGIONS.map((r) => (
              <option key={r.id} value={r.id} className="bg-slate-900 text-white">
                {r.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[11px] opacity-70">Ekin turi (FAO-56 Kc = {sim.kc})</label>
          <select
            value={crop}
            onChange={(e) => setCrop(e.target.value as HydroCropId)}
            className="mt-1 w-full rounded-lg border bg-transparent px-2.5 py-2 text-xs font-semibold"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            {(Object.keys(KC_MATRIX) as HydroCropId[]).map((k) => (
              <option key={k} value={k} className="bg-slate-900 text-white">
                {KC_MATRIX[k].label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[11px] opacity-70">Vegetatsiya fazasi</label>
          <select
            value={stage}
            onChange={(e) => setStage(e.target.value as GrowthStageId)}
            className="mt-1 w-full rounded-lg border bg-transparent px-2.5 py-2 text-xs font-semibold"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            {(Object.keys(STAGE_LABELS) as GrowthStageId[]).map((s) => (
              <option key={s} value={s} className="bg-slate-900 text-white">
                {STAGE_LABELS[s]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[11px] opacity-70">Sug‘orish texnologiyasi</label>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as IrrigationMethodId)}
            className="mt-1 w-full rounded-lg border bg-transparent px-2.5 py-2 text-xs font-semibold"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            {(Object.keys(IRRIGATION_METHODS) as IrrigationMethodId[]).map((m) => (
              <option key={m} value={m} className="bg-slate-900 text-white">
                {IRRIGATION_METHODS[m].label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex justify-between text-[11px]">
            <span className="opacity-70">Dala maydoni:</span>
            <span className="font-mono-num font-bold text-emerald-500">{areaHa} ga</span>
          </div>
          <input
            type="range"
            min={10}
            max={500}
            step={10}
            value={areaHa}
            onChange={(e) => setAreaHa(Number(e.target.value))}
            className="mt-2 w-full accent-emerald-500"
          />
        </div>

        <div>
          <div className="flex justify-between text-[11px]">
            <span className="opacity-70">Sentinel-2 NDWI (Suv indeksi):</span>
            <span className="font-mono-num font-bold text-sky-400">{ndwi.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={-0.1}
            max={0.45}
            step={0.02}
            value={ndwi}
            onChange={(e) => setNdwi(Number(e.target.value))}
            className="mt-2 w-full accent-sky-500"
          />
        </div>

        <div>
          <div className="flex justify-between text-[11px]">
            <span className="opacity-70">Tuproq sho‘rlanishi (EC):</span>
            <span className="font-mono-num font-bold text-amber-500">
              {soilEc.toFixed(1)} dS/m (+{sim.leachingPct}% yuvish)
            </span>
          </div>
          <input
            type="range"
            min={1.0}
            max={8.0}
            step={0.2}
            value={soilEc}
            onChange={(e) => setSoilEc(Number(e.target.value))}
            className="mt-2 w-full accent-amber-500"
          />
        </div>

        <div>
          <div className="flex justify-between text-[11px]">
            <span className="opacity-70">SIU 7-kunlik suv limiti:</span>
            <span className="font-mono-num font-bold">{allocatedQuotaM3.toLocaleString()} m³</span>
          </div>
          <input
            type="range"
            min={10000}
            max={150000}
            step={2000}
            value={allocatedQuotaM3}
            onChange={(e) => setAllocatedQuotaM3(Number(e.target.value))}
            className="mt-2 w-full accent-emerald-500"
          />
        </div>
      </section>

      {/* Top 4 Hydrology KPIs */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="surface-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-400">
            <Droplets className="h-4 w-4" />
            <span>Bugungi Sug‘orish Normasi</span>
          </div>
          <p className="font-mono-num mt-2 text-2xl font-extrabold text-emerald-500">
            {sim.todayM3Ha} m³/ga
          </p>
          <p className="mt-1 text-xs opacity-70">
            7 kunlik jami: <b>{sim.total7dM3Ha} m³/ga</b> ({sim.total7dParcelM3.toLocaleString()} m³)
          </p>
        </div>

        <div className="surface-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-500">
            <ShieldCheck className="h-4 w-4" />
            <span>Suv va Elektr Tejalishi</span>
          </div>
          <p className="font-mono-num mt-2 text-2xl font-extrabold text-emerald-500">
            {sim.savedVsFurrowM3.toLocaleString()} m³
          </p>
          <p className="mt-1 text-xs opacity-70">
            Egatlashga nisbatan • Nasos tejami: <b>${sim.savedEnergyUsd.toLocaleString()} / hafta</b>
          </p>
        </div>

        <div className="surface-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-500">
            <Thermometer className="h-4 w-4" />
            <span>Tuproq Holati (6 sm chuqurlik)</span>
          </div>
          <p className="font-mono-num mt-2 text-2xl font-extrabold">
            {sim.soilMoistureNow}% • {sim.soilTempNow}°C
          </p>
          <p className="mt-1 text-xs opacity-70">
            Namlik va ildiz harorati (Earth2Studio / Open-Meteo)
          </p>
        </div>

        <div className="surface-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-400">
            <Gauge className="h-4 w-4" />
            <span>SIU Suv Limiti Ijrosi</span>
          </div>
          <p
            className={`font-mono-num mt-2 text-2xl font-extrabold ${
              sim.quotaPct > 100 ? "text-rose-500" : "text-emerald-500"
            }`}
          >
            {sim.quotaPct}%
          </p>
          <p className="mt-1 text-xs opacity-70">
            {sim.quotaPct > 100
              ? "LIMITDAN OSHDI — tomchilatishga o‘tish zarur"
              : "Ajratilgan tuman kvotasi doirasida"}
          </p>
        </div>
      </section>

      {/* 72-Hour Extreme Weather Early Warning + Stress-Test Simulator */}
      <section className="surface-card rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">
              72-Soatlik Ekstremal Ob-havo Ogohlantirish Markazi (NVIDIA Earth2Studio)
            </h2>
            <p className="text-xs opacity-70">
              Jonli prognoz yoki Vazirlik/Klaster taqdimoti uchun ekstremal iqlim ssenariylarini sinab ko‘ring
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "live", label: "Jonli Prognoz", icon: ShieldCheck },
              { id: "frost_sim", label: "Sovuq urishi (-3°C)", icon: Snowflake },
              { id: "garmsel_sim", label: "Garmsel (+42°C)", icon: Flame },
              { id: "hail_sim", label: "Do‘l / Bo‘ron", icon: CloudLightning },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setScenario(id as WeatherScenarioId)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  scenario === id
                    ? "border-emerald-500 bg-emerald-500 text-emerald-950"
                    : "opacity-80 hover:opacity-100"
                }`}
                style={{ borderColor: scenario === id ? undefined : "var(--border-hairline)" }}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {sim.alerts72h.length === 0 ? (
          <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs">
            <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-500" />
            <div>
              <p className="font-bold text-emerald-500">
                Keyingi 72 soatda ekstremal iqlim xavfi aniqlanmadi ({region.name})
              </p>
              <p className="mt-0.5 opacity-80">
                Sovuq urishi, garmsel va do‘l xavfi yo‘q. Yuqoridagi tugmalar orqali ekstremal himoya protokollarini simulyatsiya qilishingiz mumkin.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {sim.alerts72h.map((al) => (
              <div
                key={al.id}
                className="rounded-xl border border-rose-500/50 bg-rose-500/10 p-4 text-xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-rose-400">
                    <AlertTriangle className="h-4 w-4" />
                    <span>{al.title}</span>
                  </div>
                  <span className="font-mono-num rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    {al.date} • {al.severity}
                  </span>
                </div>
                <p className="font-mono-num mt-1.5 font-semibold">{al.metric}</p>
                <ul className="mt-2.5 list-disc space-y-1 pl-4 opacity-90">
                  {al.protocol.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 7-Day ETc Chart & Detailed Table */}
      <section className="surface-card rounded-2xl p-5">
        <div className="mb-4">
          <h2 className="text-base font-bold">
            7-Kunlik Evapotranspiratsiya (ETc) va Sug‘orish Normasi Grafigi
          </h2>
          <p className="text-xs opacity-70">
            Har bir kun uchun bug‘lanish (mm), yog‘ingarchilik (mm) va gektariga aniq suv normasi (m³/ga)
          </p>
        </div>
        <WaterBalanceChart schedule={sim.schedule} />

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b opacity-70" style={{ borderColor: "var(--border-hairline)" }}>
              <tr>
                <th className="py-2 pr-3">Sana</th>
                <th className="py-2 pr-3">Harorat (min/max)</th>
                <th className="py-2 pr-3">Tuproq (6sm)</th>
                <th className="py-2 pr-3">Namlik / Shamol</th>
                <th className="py-2 pr-3">ET₀ → ETc</th>
                <th className="py-2 pr-3">Norma (m³/ga)</th>
                <th className="py-2">Jami Dala ({areaHa} ga)</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: "var(--border-hairline)" }}>
              {sim.schedule.map((r) => (
                <tr key={r.date} className="hover:bg-emerald-500/5">
                  <td className="py-2.5 pr-3 font-semibold">{r.label}</td>
                  <td className="font-mono-num py-2.5 pr-3">
                    {r.tempMinC}° / {r.tempMaxC}°C
                  </td>
                  <td className="font-mono-num py-2.5 pr-3">
                    {r.soilTemp6cmC}°C • {r.soilMoisturePct}%
                  </td>
                  <td className="font-mono-num py-2.5 pr-3">
                    {r.humidityPct}% • {r.windMaxMs} m/s
                  </td>
                  <td className="font-mono-num py-2.5 pr-3">
                    {r.et0Mm} → <b>{r.etcMm} mm</b>
                  </td>
                  <td className="font-mono-num py-2.5 pr-3 font-bold text-emerald-500">
                    {r.grossM3Ha} m³/ga
                  </td>
                  <td className="font-mono-num py-2.5 font-semibold">
                    {r.parcelTotalM3.toLocaleString()} m³
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* District SIU Water Efficiency Dashboard */}
      <section className="surface-card rounded-2xl p-5">
        <div className="mb-4">
          <h2 className="text-base font-bold">
            Tuman Suv Xo‘jaligi (SIU) Kvota va Samaradorlik Dashboardi (B2G)
          </h2>
          <p className="text-xs opacity-70">
            Ajratilgan suv limiti, real sarf, FAO-56 optimal ehtiyoj va 1 m³ suvning iqtisodiy unumdorligi ($/m³)
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b opacity-70" style={{ borderColor: "var(--border-hairline)" }}>
              <tr>
                <th className="py-2.5 pr-4">Tuman / Viloyat</th>
                <th className="py-2.5 pr-4">Ajratilgan Limit</th>
                <th className="py-2.5 pr-4">Real Sarf</th>
                <th className="py-2.5 pr-4">FAO-56 Optimal</th>
                <th className="py-2.5 pr-4">Foydali Ish (FIK)</th>
                <th className="py-2.5 pr-4">Unumdorlik ($/m³)</th>
                <th className="py-2.5">Holat</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: "var(--border-hairline)" }}>
              {DISTRICT_SIU_QUOTAS.map((row) => (
                <tr key={row.district} className="hover:bg-emerald-500/5">
                  <td className="py-3 pr-4 font-semibold">
                    {row.district} <span className="opacity-60">({row.region})</span>
                  </td>
                  <td className="font-mono-num py-3 pr-4">{row.allocatedMlnM3} mln m³</td>
                  <td className="font-mono-num py-3 pr-4 font-bold">{row.actualMlnM3} mln m³</td>
                  <td className="font-mono-num py-3 pr-4 text-sky-400">{row.optimalFaoMlnM3} mln m³</td>
                  <td className="font-mono-num py-3 pr-4">{row.efficiencyPct}%</td>
                  <td className="font-mono-num py-3 pr-4 font-bold text-emerald-500">
                    ${row.productivityUsdPerM3.toFixed(2)} / m³
                  </td>
                  <td className="py-3">
                    <span
                      className={`rounded-md px-2.5 py-1 text-[10px] font-bold ${
                        row.status === "TEJAMKOR"
                          ? "bg-emerald-500/15 text-emerald-500"
                          : row.status === "ME'YORDA"
                            ? "bg-sky-500/15 text-sky-400"
                            : "bg-rose-500/20 text-rose-500"
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
