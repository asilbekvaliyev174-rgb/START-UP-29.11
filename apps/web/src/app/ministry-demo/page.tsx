"use client";

import { useState } from "react";
import { CheckCircle2, Droplets, Landmark, ShieldCheck, TrendingUp, QrCode } from "lucide-react";

const GATEWAY_URL = process.env.NEXT_PUBLIC_AI_CORE_URL || "http://localhost:8080";

const DEFAULT_FOOD_BALANCE = [
  { crop: "Piyoz (Onion)", forecast: "148,000 t", need: "110,000 t", signal: "EXPORT_SURPLUS (+38k t)", tone: "text-emerald-500" },
  { crop: "Kartoshka (Potato)", forecast: "182,000 t", need: "205,000 t", signal: "DEFICIT (-23k t • Zaxira kerak)", tone: "text-amber-500" },
  { crop: "Bug‘doy (Wheat)", forecast: "695,000 t", need: "640,000 t", signal: "BALANCED (Barqaror)", tone: "text-emerald-400" },
  { crop: "Uzum va Meva", forecast: "310,000 t", need: "195,000 t", signal: "EXPORT_SURPLUS (+115k t)", tone: "text-emerald-500" },
];

export default function MinistryGovTechDemoPage() {
  const [liveBundle, setLiveBundle] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(false);

  async function refreshLiveBundle() {
    setLoading(true);
    try {
      const res = await fetch(`${GATEWAY_URL}/api/v1/govtech/ministry-demo-bundle`);
      const json = await res.json();
      setLiveBundle(json.data || json);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-6 py-8">
      {/* Executive Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-500">
            <Landmark className="h-3.5 w-3.5" />
            <span>VAZIRLIK TAQDIMOT REJIMI • FARG‘ONA VILOYATI PILOT</span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight md:text-3xl">
            Qishloq Xo‘jaligi hamda Iqtisodiyot va Moliya Vazirliklari Boshqaruv Markazi
          </h1>
        </div>
        <button
          onClick={refreshLiveBundle}
          disabled={loading}
          className="rounded-xl px-5 py-3 text-xs font-bold"
          style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-ink)" }}
        >
          {loading ? "Jonli ma'lumot yuklanmoqda..." : "Jonli API Taqdimotni Yangilash"}
        </button>
      </div>

      {/* 1. Davlat Tizimlari Bilan Sinxronizatsiya Status Strip */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Agroportal (QXV)", "GeoJSON Kontur Sync", "READY • 18ms"],
          ["E-IJARA", "Yer ijarasi & Kadastr", "READY • 22ms"],
          ["Soliq (STIR/JSHSHIR)", "Qarzsizlik & Ishchilar", "READY • 15ms"],
          ["NVIDIA NIM & Sentinel-2", "STAC + VLM + Earth2Studio", "ACTIVE • 12ms"],
        ].map(([name, desc, stat]) => (
          <div key={name} className="surface-card rounded-xl p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">{name}</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="mt-1 text-[11px] opacity-70">{desc}</p>
            <p className="font-mono-num mt-2 text-[11px] font-semibold text-emerald-500">{stat}</p>
          </div>
        ))}
      </section>

      {/* 2. Top 4 Strategic Ministry Modules */}
      <section className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        <div className="surface-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-500">
            <ShieldCheck className="h-4 w-4" />
            <span>Satellite Proof-of-Subsidy</span>
          </div>
          <p className="font-mono-num mt-2 text-2xl font-bold">500 mln so‘m</p>
          <p className="mt-1 text-xs opacity-75">
            NDVI: 0.21 → 0.54 • <b>TASDIQLANDI (Maqsadli sarf)</b>
          </p>
        </div>

        <div className="surface-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-500">
            <Droplets className="h-4 w-4" />
            <span>Suv Samaradorligi ($/m³)</span>
          </div>
          <p className="font-mono-num mt-2 text-2xl font-bold">$1.30 / m³</p>
          <p className="mt-1 text-xs opacity-75">Reyting: <b>A</b> • EC: 3.8 dS/m (Gipslash tavsiyasi)</p>
        </div>

        <div className="surface-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-500">
            <TrendingUp className="h-4 w-4" />
            <span>"Oq" Buxgalteriya Rag‘bati</span>
          </div>
          <p className="font-mono-num mt-2 text-2xl font-bold">+85 ball</p>
          <p className="mt-1 text-xs opacity-75">Kredit: 627 → 712 • Stavka <b>-2.5% arzon</b></p>
        </div>

        <div className="surface-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-500">
            <QrCode className="h-4 w-4" />
            <span>GlobalG.A.P. QR Eksport</span>
          </div>
          <p className="font-mono-num mt-2 text-2xl font-bold">EU / BAA PASS</p>
          <p className="mt-1 text-xs opacity-75">22 t Rizamat uzumi • +$3,680 Carbon Credit</p>
        </div>
      </section>

      {/* 3. National Food Balance & Price Stabilization Radar */}
      <section className="surface-card rounded-2xl p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold">
              Oziq-Ovqat Xavfsizligi va Narx Barqarorligi Radari (Farg‘ona)
            </h2>
            <p className="text-xs opacity-70">
              Kutilayotgan hosil vs. ichki iste'mol me'yori — defitsit va eksport signallari
            </p>
          </div>
          <span className="font-mono-num rounded-lg bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-500">
            Food Security Index: 93.2 / 100
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b opacity-70" style={{ borderColor: "var(--border-hairline)" }}>
                <th className="py-2.5">Mahsulot</th>
                <th className="py-2.5">Kutilayotgan Hosil</th>
                <th className="py-2.5">Ichki Ehtiyoj</th>
                <th className="py-2.5">Vazirlik Signali</th>
              </tr>
            </thead>
            <tbody>
              {DEFAULT_FOOD_BALANCE.map((row) => (
                <tr key={row.crop} className="border-b" style={{ borderColor: "var(--border-hairline)" }}>
                  <td className="py-3 font-semibold">{row.crop}</td>
                  <td className="font-mono-num py-3">{row.forecast}</td>
                  <td className="font-mono-num py-3">{row.need}</td>
                  <td className={`py-3 font-bold ${row.tone}`}>{row.signal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {liveBundle && (
        <section className="surface-card rounded-2xl p-5">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-emerald-500">
            Jonli Gateway Bundle (/api/v1/govtech/ministry-demo-bundle)
          </p>
          <pre className="font-mono-num max-h-80 overflow-auto text-xs opacity-90">
            {JSON.stringify(liveBundle, null, 2)}
          </pre>
        </section>
      )}
    </main>
  );
}
