"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useDesignSystem } from "@/components/Providers";

const VirtualizedLedgerTable = dynamic(
  () => import("@/components/VirtualizedLedgerTable"),
  {
    ssr: false,
    loading: () => <div className="skeleton-shimmer h-72 w-full rounded-2xl" />,
  }
);

const GATEWAY_URL = process.env.NEXT_PUBLIC_AI_CORE_URL || "http://localhost:8080";

export default function FinanceAndSubsidyPage() {
  const { region } = useDesignSystem();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [loading, setLoading] = useState(false);
  const [subsidyData, setSubsidyData] = useState<Record<string, unknown> | null>(null);

  async function checkSubsidy() {
    setLoading(true);
    try {
      const res = await fetch(`${GATEWAY_URL}/api/v1/uz/subsidy-autopilot`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          farm_name: "Oltiariq Zamin Bog'lari FX",
          inn: "309845112",
          district: region,
          parcel_id: "UZ-OLTIARIQ-04",
          area_ha: 50,
          crop_type: "Uzumzor va G'alla",
          ndvi_live: 0.41,
          ndwi_live: -0.12,
          salinity_ec_dsm: 4.2,
        }),
      });
      const json = await res.json();
      setSubsidyData(json.data || json);
      setStep(2);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-500">
            Agro-Moliya & Subsidiyalar
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            3-Qadamli Subsidiya Avtopiloti va Xo‘jalik Xarajatlari
          </h1>
        </div>
        <span className="font-mono-num rounded-lg border px-3 py-1.5 text-xs" style={{ borderColor: "var(--border-hairline)" }}>
          Bank Reytingi: 627 / 950 (BBB)
        </span>
      </div>

      {/* 3-Step Uzum / MyGov Simple Subsidy Flow */}
      <section className="surface-card rounded-2xl p-6">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            [1, "1. Subsidiyani tekshirish"],
            [2, "2. Ma'lumotni tasdiqlash"],
            [3, "3. Agrosubsidiyaga yuborish"],
          ].map(([n, label]) => (
            <div
              key={n as number}
              className="rounded-xl border px-4 py-3 text-xs font-semibold"
              style={{
                borderColor: step === n ? "var(--accent-primary)" : "var(--border-hairline)",
                backgroundColor: step === n ? "var(--bg-elevated)" : "transparent",
              }}
            >
              {label}
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs opacity-75">Aniqlangan jami davlat subsidiyasi (50 ga):</p>
            <p className="font-mono-num text-2xl font-bold text-emerald-500">
              {subsidyData
                ? `${Number(subsidyData.total_subsidy_uzs || 0).toLocaleString()} so‘m`
                : "775,000,000 so‘m"}
            </p>
          </div>
          {step === 1 && (
            <button
              onClick={checkSubsidy}
              disabled={loading}
              className="rounded-xl px-5 py-3 text-sm font-bold"
              style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-ink)" }}
            >
              {loading ? "Tekshirilmoqda..." : "1. Subsidiyamni Tekshirish"}
            </button>
          )}
          {step === 2 && (
            <button
              onClick={() => setStep(3)}
              className="rounded-xl px-5 py-3 text-sm font-bold"
              style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-ink)" }}
            >
              2. Satellite Proof-of-Work bilan Tasdiqlash
            </button>
          )}
          {step === 3 && (
            <span className="rounded-xl bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-400">
              ✓ Ariza Agrosubsidiya AT ga muvaffaqiyatli yuborildi!
            </span>
          )}
        </div>
      </section>

      <VirtualizedLedgerTable />
    </main>
  );
}
