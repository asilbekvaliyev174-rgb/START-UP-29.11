"use client";

import { useState } from "react";

type Mode = "farmer" | "ministry";

interface TwinResponse {
  twin_snapshot?: {
    parcel_id: string;
    region: string;
    crop_type: string;
    area_ha: number;
    ndvi_mean: number;
    ndwi_mean: number;
    stress_level: string;
    intervention_cost_usd: number;
    expected_revenue_saved_usd: number;
    net_financial_gain_usd: number;
    agro_credit_score: number;
    export_readiness: string;
  };
  executive_decision?: string;
  models_used?: string[];
}

const API_BASE = process.env.NEXT_PUBLIC_AI_CORE_URL || "http://localhost:8000";

export default function AgroOSDashboard() {
  const [mode, setMode] = useState<Mode>("farmer");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TwinResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runDigitalTwin() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/v1/satellite/live-analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          parcel_id: mode === "farmer" ? "UZ-FERG-LIVE-01" : "UZ-SIRDARYO-CLUSTER-01",
          region: mode === "farmer" ? "Fergana Valley" : "Sirdaryo Basin",
          lat: mode === "farmer" ? 40.3864 : 40.8436,
          lon: mode === "farmer" ? 71.7864 : 68.6617,
          crop_type: "Winter Wheat",
          area_ha: mode === "farmer" ? 60 : 1200,
          mode,
          use_llm: true,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setResult(await res.json());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Connection error");
    } finally {
      setLoading(false);
    }
  }

  const snap = result?.twin_snapshot;

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-emerald-900/60 pb-6">
        <div>
          <p className="text-xs uppercase tracking-widest text-emerald-400">
            Geo-Financial Digital Twin
          </p>
          <h1 className="text-3xl font-bold tracking-tight">
            TERRA-MIND AI <span className="text-emerald-400">AGRO-OS GLOBAL</span>
          </h1>
        </div>
        <div className="flex rounded-xl border border-emerald-800 bg-emerald-950/60 p-1">
          <button
            onClick={() => setMode("farmer")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              mode === "farmer"
                ? "bg-emerald-500 text-emerald-950"
                : "text-emerald-200 hover:text-white"
            }`}
          >
            Fermer Rejimi (SaaS)
          </button>
          <button
            onClick={() => setMode("ministry")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              mode === "ministry"
                ? "bg-emerald-500 text-emerald-950"
                : "text-emerald-200 hover:text-white"
            }`}
          >
            Vazirlik Rejimi (GovTech)
          </button>
        </div>
      </header>

      <section className="mt-8 grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-emerald-900 bg-emerald-950/40 p-5">
          <p className="text-xs text-emerald-300">NDVI / NDWI Holati</p>
          <p className="mt-2 text-2xl font-semibold">
            {snap ? `${snap.ndvi_mean} / ${snap.ndwi_mean}` : "0.39 / -0.11"}
          </p>
          <p className="mt-1 text-xs text-amber-300">
            {snap ? snap.stress_level : "Tahlil kutilmoqda"}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-900 bg-emerald-950/40 p-5">
          <p className="text-xs text-emerald-300">Sof Moliyaviy Foyda (Net ROI)</p>
          <p className="mt-2 text-2xl font-semibold text-emerald-400">
            {snap ? `$${snap.net_financial_gain_usd.toLocaleString()}` : "—"}
          </p>
          <p className="mt-1 text-xs text-emerald-200/70">
            1C Tannarx + Hosil Saqlash Hisobi
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-900 bg-emerald-950/40 p-5">
          <p className="text-xs text-emerald-300">Geo Agro-Kredit Skoringi</p>
          <p className="mt-2 text-2xl font-semibold">
            {snap ? `${snap.agro_credit_score} / 950` : "—"}
          </p>
          <p className="mt-1 text-xs text-emerald-200/70">
            {snap ? snap.export_readiness : "GlobalG.A.P. & Subsidiya"}
          </p>
        </div>
      </section>

      <section className="mt-8 rounded-2xl border border-emerald-900 bg-emerald-950/40 p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold">
            5-Agent LangGraph Digital Twin Orkestratori
          </h2>
          <button
            onClick={runDigitalTwin}
            disabled={loading}
            className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-emerald-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            {loading ? "NVIDIA Nemotron tahlil qilmoqda..." : "Digital Twin Tahlilini Ishga Tushirish"}
          </button>
        </div>

        {error && (
          <p className="mt-4 rounded-lg bg-red-950/60 p-3 text-sm text-red-300">
            Xato: {error}
          </p>
        )}

        {result?.executive_decision && (
          <div className="mt-5 whitespace-pre-wrap rounded-xl border border-emerald-800/70 bg-black/30 p-4 text-sm leading-relaxed text-emerald-100">
            {result.executive_decision}
          </div>
        )}
      </section>
    </main>
  );
}
