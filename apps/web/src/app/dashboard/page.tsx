"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useDesignSystem } from "@/components/Providers";

const YieldTrendChart = dynamic(() => import("@/components/YieldTrendChart"), {
  ssr: false,
  loading: () => <div className="skeleton-shimmer h-64 w-full rounded-xl" />,
});

const GATEWAY_URL = process.env.NEXT_PUBLIC_AI_CORE_URL || "http://localhost:8080";

export default function PrecisionCommandCenterPage() {
  const { region } = useDesignSystem();
  const [showDeepDive, setShowDeepDive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [liveData, setLiveData] = useState<Record<string, unknown> | null>(null);

  async function runLiveSync() {
    setLoading(true);
    try {
      const res = await fetch(`${GATEWAY_URL}/api/v1/deeptech/full-council`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          parcel_id: "UZ-OLTIARIQ-04",
          region,
          lat: 40.3864,
          lon: 71.7864,
          crop_type: "Winter Wheat",
          area_ha: 50,
          mode: "farmer",
          use_llm: false,
        }),
      });
      const json = await res.json();
      setLiveData(json.data || json);
      setShowDeepDive(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-500">
            Boshqaruv Markazi • {region}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Geo-Moliyaviy Holat (Progressive Overview)
          </h1>
        </div>
        <button
          onClick={runLiveSync}
          disabled={loading}
          className="rounded-xl px-5 py-2.5 text-xs font-bold transition disabled:opacity-50"
          style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-ink)" }}
        >
          {loading ? "Sinxronlanmoqda..." : "Jonli Sentinel-2 + Pareto Tahlil"}
        </button>
      </div>

      {/* Top 20% Critical KPIs — Clean 1px Hairlines & Tabular Nums */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Sof Foyda (45 kun)", "$60,796", "+22% suv tejalishi bilan"],
          ["Virtual IoT Namlik", "29.6%", "EC: 4.2 dS/m • $37,500 tejaldi"],
          ["Bank Agro-Skoring", "627 / 950", "BBB • Limit $18,362"],
          ["Davlat Subsidiyasi", "775 mln", "1-klik Agrosubsidiya tayyor"],
        ].map(([label, metric, sub]) => (
          <div key={label} className="surface-card rounded-2xl p-5">
            <p className="text-xs opacity-70">{label}</p>
            <p className="font-mono-num mt-2 text-2xl font-bold text-emerald-500">{metric}</p>
            <p className="mt-1 text-xs opacity-70">{sub}</p>
          </div>
        ))}
      </section>

      {/* Lazy-Loaded Retina Recharts Visualization */}
      <section className="surface-card rounded-2xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold">Sof Foyda Dinamikasi (Pareto Simulyatsiya)</h2>
            <p className="text-xs opacity-65">5 haftalik prognoz • USD (tabular-nums)</p>
          </div>
          <span className="font-mono-num text-xs font-semibold text-emerald-500">+44.4% o‘sish</span>
        </div>
        <YieldTrendChart />
      </section>

      {/* Progressive Disclosure: 80% Deep Telemetry Collapsed by Default */}
      <section className="surface-card rounded-2xl p-5">
        <button
          onClick={() => setShowDeepDive((v) => !v)}
          className="flex w-full items-center justify-between text-left text-sm font-semibold"
        >
          <span>Chuqur Telemetriya (Virtual IoT, Pareto Bahsi, Safety Guardrail)</span>
          {showDeepDive ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showDeepDive && (
          <div className="mt-4">
            {liveData ? (
              <pre className="font-mono-num max-h-80 overflow-auto rounded-xl border p-4 text-xs" style={{ borderColor: "var(--border-hairline)" }}>
                {JSON.stringify(liveData, null, 2)}
              </pre>
            ) : (
              <p className="text-xs opacity-70">
                Yuqoridagi <b>Jonli Sentinel-2 + Pareto Tahlil</b> tugmasini bosing — 5 ta DeepTech yadro natijalari shu yerda ochiladi.
              </p>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
