"use client";

import { useState } from "react";

type Mode = "farmer" | "ministry" | "bank";

interface DeepTechResponse {
  satellite_meta?: { scene_id?: string; cloud_cover_pct?: number; ndvi_live?: number };
  virtual_iot?: {
    virtual_soil_moisture_pct: number;
    virtual_soil_salinity_ec_dsm: number;
    salinity_class: string;
    canopy_heat_stress_index: number;
    hardware_capex_saved_usd: number;
  };
  pareto_council?: {
    selected_scenario_id: string;
    selected_scenario: {
      label: string;
      projected_yield_t_ha: number;
      water_saved_pct: number;
      net_profit_usd: number;
      eu_mrl_compliance_score: number;
    };
    debate_log: string[];
  };
  bank_credit_report?: {
    agro_credit_score: number;
    risk_tier: string;
    recommended_credit_limit_usd: number;
    suggested_apr_pct: number;
  };
  parametric_insurance?: {
    triggered: boolean;
    auto_payout_usd: number;
    trigger_events: string[];
  };
  safety_certificate?: {
    substance: string;
    status: string;
    eu_export_safe: boolean;
  };
  executive_decision?: string;
}

const API_BASE = process.env.NEXT_PUBLIC_AI_CORE_URL || "http://localhost:8000";

export default function AgroOSDashboard() {
  const [mode, setMode] = useState<Mode>("farmer");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DeepTechResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runDeepTechCouncil() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/v1/deeptech/full-council`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          parcel_id: mode === "ministry" ? "UZ-SIRDARYO-CLUSTER-01" : "UZ-FERG-050",
          region: mode === "ministry" ? "Sirdaryo Basin" : "Fergana Valley",
          lat: mode === "ministry" ? 40.8436 : 40.3864,
          lon: mode === "ministry" ? 68.6617 : 71.7864,
          crop_type: "Intensive Orchard / Cotton-Wheat",
          area_ha: mode === "ministry" ? 1200 : 50,
          mode,
          proposed_substance: "potassium_nitrate",
          proposed_dose_per_ha: 10.0,
          days_to_harvest: 45,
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

  const viot = result?.virtual_iot;
  const pareto = result?.pareto_council;
  const credit = result?.bank_credit_report;
  const ins = result?.parametric_insurance;
  const safety = result?.safety_certificate;

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-emerald-900/60 pb-6">
        <div>
          <p className="text-xs uppercase tracking-widest text-emerald-400">
            NVIDIA Physical AI • Geo-Financial Digital Twin
          </p>
          <h1 className="text-3xl font-bold tracking-tight">
            TERRA-MIND AI <span className="text-emerald-400">AGRO-OS GLOBAL</span>
          </h1>
        </div>
        <div className="flex rounded-xl border border-emerald-800 bg-emerald-950/60 p-1">
          {(
            [
              ["farmer", "Fermer / Klaster"],
              ["ministry", "Vazirlik (GovTech)"],
              ["bank", "Bank / FinTech"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setMode(id)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                mode === id
                  ? "bg-emerald-500 text-emerald-950"
                  : "text-emerald-200 hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <section className="mt-8 grid gap-5 md:grid-cols-4">
        <div className="rounded-2xl border border-emerald-900 bg-emerald-950/40 p-5">
          <p className="text-xs text-emerald-300">Virtual IoT (10×10m)</p>
          <p className="mt-2 text-xl font-semibold">
            {viot ? `${viot.virtual_soil_moisture_pct}% namlik` : "—"}
          </p>
          <p className="mt-1 text-xs text-emerald-200/70">
            {viot
              ? `EC: ${viot.virtual_soil_salinity_ec_dsm} dS/m • $${viot.hardware_capex_saved_usd.toLocaleString()} tejaldi`
              : "Zero-Hardware Sensor"}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-900 bg-emerald-950/40 p-5">
          <p className="text-xs text-emerald-300">Pareto Sof Foyda (45 kun)</p>
          <p className="mt-2 text-xl font-semibold text-emerald-400">
            {pareto ? `$${pareto.selected_scenario.net_profit_usd.toLocaleString()}` : "—"}
          </p>
          <p className="mt-1 text-xs text-emerald-200/70">
            {pareto
              ? `Suv tejaldi: ${pareto.selected_scenario.water_saved_pct}% • EU MRL: ${pareto.selected_scenario.eu_mrl_compliance_score}`
              : "Causal What-If + Game Theory"}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-900 bg-emerald-950/40 p-5">
          <p className="text-xs text-emerald-300">Bank Agro-Kredit Skoringi</p>
          <p className="mt-2 text-xl font-semibold">
            {credit ? `${credit.agro_credit_score} (${credit.risk_tier})` : "—"}
          </p>
          <p className="mt-1 text-xs text-emerald-200/70">
            {credit
              ? `Limit: $${credit.recommended_credit_limit_usd.toLocaleString()} @ ${credit.suggested_apr_pct}%`
              : "3-yillik Sentinel + 1C/Didox"}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-900 bg-emerald-950/40 p-5">
          <p className="text-xs text-emerald-300">Parametrik Sug‘urta & Guardrail</p>
          <p className="mt-2 text-xl font-semibold">
            {safety ? safety.status : "—"}
          </p>
          <p className="mt-1 text-xs text-emerald-200/70">
            {ins
              ? `Sug‘urta trigger: ${ins.triggered ? `$${ins.auto_payout_usd.toLocaleString()}` : "Normada"}`
              : "Symbolic Safety Gate"}
          </p>
        </div>
      </section>

      <section className="mt-8 rounded-2xl border border-emerald-900 bg-emerald-950/40 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-semibold">
            5-Engine DeepTech Council (Sentinel-2 + Virtual IoT + Pareto + FinTech + Nemotron)
          </h2>
          <button
            onClick={runDeepTechCouncil}
            disabled={loading}
            className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-emerald-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            {loading ? "5 ta yadro ishlayapti..." : "DeepTech Kengashni Ishga Tushirish"}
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
