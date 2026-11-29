"use client";

import { useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { Badge, Button, Card } from "@/components/ui/primitives";

type RoleTab = "govtech" | "farm" | "livestock" | "fintech";

const API_BASE = process.env.NEXT_PUBLIC_AI_CORE_URL || "http://localhost:8000";

export default function MultiTenantDashboardPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<RoleTab>("govtech");
  const [loading, setLoading] = useState(false);
  const [liveData, setLiveData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function fetchRoleTelemetry(targetRole: RoleTab) {
    setLoading(true);
    setError(null);
    try {
      let url = `${API_BASE}/api/v1/deeptech/full-council`;
      let body: Record<string, unknown> = {
        parcel_id: "UZ-OLTIARIQ-04",
        region: "Fergana Valley",
        lat: 40.3864,
        lon: 71.7864,
        area_ha: 50,
        mode: "farmer",
        use_llm: false,
      };

      if (targetRole === "govtech") {
        url = `${API_BASE}/api/v1/uz/subsidy-autopilot`;
        body = {
          farm_name: "Oltiariq Zamin Bog'lari FX",
          inn: "309845112",
          district: "Oltiariq tumani",
          parcel_id: "UZ-OLTIARIQ-04",
          area_ha: 50,
          crop_type: "Uzumzor va G'alla",
          ndvi_live: 0.38,
          ndwi_live: -0.14,
          salinity_ec_dsm: 4.2,
        };
      } else if (targetRole === "livestock") {
        url = `${API_BASE}/api/v1/verticals/livestock/ration`;
        body = { farm_name: "Toshkent Sut Chorva Klasteri", herd_size: 120, daily_milk_yield_l: 28.0 };
      } else if (targetRole === "fintech") {
        url = `${API_BASE}/api/v1/verticals/carbon-traceability/passport`;
        body = { farm_name: "Oltiariq Zamin Bog'lari FX", parcel_id: "UZ-OLTIARIQ-04", area_ha: 50, lot_weight_tons: 22 };
      }

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setLiveData(await res.json());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "AI Core ulanish xatosi");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge>Multi-Tenant Enterprise & GovTech OS</Badge>
          <h1 className="mt-2 text-2xl font-bold text-white md:text-3xl">
            {t.nav.dashboard}
          </h1>
        </div>
        <Button onClick={() => fetchRoleTelemetry(role)} disabled={loading}>
          {loading ? "AI Core dan yuklanmoqda..." : "Jonli API Ma'lumotini Yangilash"}
        </Button>
      </div>

      {/* 4-Role Switcher */}
      <div className="mt-6 grid gap-2 rounded-2xl border border-emerald-900 bg-emerald-950/40 p-1.5 sm:grid-cols-2 lg:grid-cols-4">
        {(
          [
            ["govtech", t.roles.govtech],
            ["farm", t.roles.farm],
            ["livestock", t.roles.livestock],
            ["fintech", t.roles.fintech],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => {
              setRole(id);
              setLiveData(null);
            }}
            className={`rounded-xl px-4 py-2.5 text-xs font-bold transition ${
              role === id
                ? "bg-emerald-500 text-emerald-950"
                : "text-emerald-200 hover:bg-emerald-900/50 hover:text-white"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Role-Specific KPI Cards */}
      {role === "govtech" && (
        <section className="mt-6 grid gap-5 md:grid-cols-4">
          <Card>
            <p className="text-xs text-emerald-300">Oziq-ovqat Xavfsizligi Indeksi</p>
            <p className="mt-2 text-2xl font-bold text-emerald-400">92.4 / 100</p>
            <p className="mt-1 text-xs text-emerald-200/70">14 ta viloyat real-vaqt balansi</p>
          </Card>
          <Card>
            <p className="text-xs text-emerald-300">SIU Suv Tejalishi</p>
            <p className="mt-2 text-2xl font-bold text-white">18.5%</p>
            <p className="mt-1 text-xs text-emerald-200/70">NDWI adolatli navbat (0.96 indeks)</p>
          </Card>
          <Card>
            <p className="text-xs text-emerald-300">Satellite Proof-of-Work Subsidiya</p>
            <p className="mt-2 text-2xl font-bold text-emerald-400">775 mln so‘m</p>
            <p className="mt-1 text-xs text-emerald-200/70">1-klik Agrosubsidiya tayyor</p>
          </Card>
          <Card>
            <p className="text-xs text-emerald-300">Qonuniylashgan 1C Aylanma</p>
            <p className="mt-2 text-2xl font-bold text-white">+41.2%</p>
            <p className="mt-1 text-xs text-emerald-200/70">Ovozli AI → Soliq/Didox sinxron</p>
          </Card>
        </section>
      )}

      {role === "farm" && (
        <section className="mt-6 grid gap-5 md:grid-cols-4">
          <Card>
            <p className="text-xs text-emerald-300">Live Sentinel-2 NDVI / NDWI</p>
            <p className="mt-2 text-2xl font-bold text-white">0.39 / -0.11</p>
            <p className="mt-1 text-xs text-amber-300">Farg‘ona 50 ga • 4-kontur</p>
          </Card>
          <Card>
            <p className="text-xs text-emerald-300">Zero-Hardware Virtual IoT</p>
            <p className="mt-2 text-2xl font-bold text-emerald-400">29.6% namlik</p>
            <p className="mt-1 text-xs text-emerald-200/70">EC: 4.2 dS/m • $37,500 tejaldi</p>
          </Card>
          <Card>
            <p className="text-xs text-emerald-300">Pareto 45-kunlik Sof Foyda</p>
            <p className="mt-2 text-2xl font-bold text-emerald-400">$60,796</p>
            <p className="mt-1 text-xs text-emerald-200/70">Tomchilatib + EU MRL-toza IPM</p>
          </Card>
          <Card>
            <p className="text-xs text-emerald-300">Texnika GPS & Yoqilg‘i Auditi</p>
            <p className="mt-2 text-2xl font-bold text-amber-300">198 L anomaliya</p>
            <p className="mt-1 text-xs text-emerald-200/70">Dizel o‘g‘irligi nazorati faol</p>
          </Card>
        </section>
      )}

      {role === "livestock" && (
        <section className="mt-6 grid gap-5 md:grid-cols-4">
          <Card>
            <p className="text-xs text-emerald-300">Sut Chorvasi TMR Ratsioni</p>
            <p className="mt-2 text-2xl font-bold text-white">21.24 kg/bosh</p>
            <p className="mt-1 text-xs text-emerald-200/70">16.8% oqsil • 120 bosh poda</p>
          </Card>
          <Card>
            <p className="text-xs text-emerald-300">30-kunlik Chorva Sof Marjasi</p>
            <p className="mt-2 text-2xl font-bold text-emerald-400">$23,976</p>
            <p className="mt-1 text-xs text-emerald-200/70">IOFC: $6.66 / bosh / kun</p>
          </Card>
          <Card>
            <p className="text-xs text-emerald-300">Issiqxona VPD & CO₂ Nazorati</p>
            <p className="mt-2 text-2xl font-bold text-emerald-400">0.955 kPa</p>
            <p className="mt-1 text-xs text-emerald-200/70">CO₂ → 900 ppm (+18% fotosintez)</p>
          </Card>
          <Card>
            <p className="text-xs text-emerald-300">Bog‘dorchilik Frost & Brix</p>
            <p className="mt-2 text-2xl font-bold text-amber-300">-0.5°C Frost!</p>
            <p className="mt-1 text-xs text-emerald-200/70">Brix 17.5 • EU Extra Class (+35%)</p>
          </Card>
        </section>
      )}

      {role === "fintech" && (
        <section className="mt-6 grid gap-5 md:grid-cols-4">
          <Card>
            <p className="text-xs text-emerald-300">Bank Agro-Credit Score</p>
            <p className="mt-2 text-2xl font-bold text-emerald-400">627 / 950 (BBB)</p>
            <p className="mt-1 text-xs text-emerald-200/70">Limit: $18,362 @ 18.5% APR</p>
          </Card>
          <Card>
            <p className="text-xs text-emerald-300">Parametrik Sug‘urta Triggeri</p>
            <p className="mt-2 text-2xl font-bold text-amber-300">$10,283 to‘lov</p>
            <p className="mt-1 text-xs text-emerald-200/70">Dalaga komissiyasiz avtomatik</p>
          </Card>
          <Card>
            <p className="text-xs text-emerald-300">B2B Eksport Birjasi (EU/BAA)</p>
            <p className="mt-2 text-2xl font-bold text-emerald-400">+$9,680 marja</p>
            <p className="mt-1 text-xs text-emerald-200/70">22 t Rizamat uzumi • GlobalG.A.P.</p>
          </Card>
          <Card>
            <p className="text-xs text-emerald-300">Uglerod Kreditlari (Verra)</p>
            <p className="mt-2 text-2xl font-bold text-white">+$3,680 / yil</p>
            <p className="mt-1 text-xs text-emerald-200/70">115 tCO₂e + Blockchain QR Pasport</p>
          </Card>
        </section>
      )}

      {error && (
        <p className="mt-6 rounded-xl border border-red-800 bg-red-950/50 p-4 text-xs text-red-200">
          API Xatosi: {error}
        </p>
      )}

      {liveData && (
        <Card className="mt-6">
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-emerald-400">
            Live AI Core JSON Response ({role})
          </p>
          <pre className="max-h-96 overflow-auto rounded-xl bg-black/50 p-4 text-xs text-emerald-200">
            {JSON.stringify(liveData, null, 2)}
          </pre>
        </Card>
      )}
    </main>
  );
}
