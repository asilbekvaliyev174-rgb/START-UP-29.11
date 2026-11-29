"use client";

import { useState } from "react";

const GATEWAY_URL = process.env.NEXT_PUBLIC_AI_CORE_URL || "http://localhost:8080";

export default function AgroMarketAndExportPage() {
  const [output, setOutput] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(false);

  async function runAction(path: string, body: Record<string, unknown>) {
    setLoading(true);
    try {
      const res = await fetch(`${GATEWAY_URL}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      setOutput(json.data || json);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-500">
          Agro-Birja & Eksport
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">
          B2B Kooperatsiya, Farm-to-Fork QR Pasport & Vazirlik Hisobotlari
        </h1>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <div className="surface-card flex flex-col justify-between rounded-2xl p-5">
          <div>
            <p className="text-xs opacity-70">Group-Buy Ulgurji Xarid</p>
            <p className="font-mono-num mt-2 text-2xl font-bold text-emerald-500">-15% chegirma</p>
            <p className="mt-1 text-xs opacity-75">44 t selitra zavoddan to‘g‘ridan-to‘g‘ri</p>
          </div>
          <button
            onClick={() =>
              runAction("/api/v1/uz/cooperative/group-buy", {
                district: "Oltiariq tumani",
                product_name: "Ammiakli selitra",
                retail_price_uzs_per_ton: 4200000,
                farmer_orders: [
                  { farm_name: "Oltiariq Zamin FX", tons: 20 },
                  { farm_name: "Quva Baraka FX", tons: 24 },
                ],
              })
            }
            disabled={loading}
            className="mt-5 rounded-xl py-2.5 text-xs font-bold"
            style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-ink)" }}
          >
            Chegirmani Hisoblash
          </button>
        </div>

        <div className="surface-card flex flex-col justify-between rounded-2xl p-5">
          <div>
            <p className="text-xs opacity-70">GlobalG.A.P. QR Pasport & Carbon</p>
            <p className="font-mono-num mt-2 text-2xl font-bold">+$3,680 / yil</p>
            <p className="mt-1 text-xs opacity-75">SHA-256 pasport + 115 tCO₂e uglerod krediti</p>
          </div>
          <button
            onClick={() =>
              runAction("/api/v1/verticals/carbon-traceability/passport", {
                farm_name: "Oltiariq Zamin Bog'lari FX",
                parcel_id: "UZ-OLTIARIQ-04",
                area_ha: 50,
                lot_weight_tons: 22,
              })
            }
            disabled={loading}
            className="mt-5 rounded-xl py-2.5 text-xs font-bold"
            style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-ink)" }}
          >
            QR Pasport Yaratish
          </button>
        </div>

        <div className="surface-card flex flex-col justify-between rounded-2xl p-5">
          <div>
            <p className="text-xs opacity-70">Vazirlik Executive Briefing</p>
            <p className="font-mono-num mt-2 text-2xl font-bold">PDF / PPTX</p>
            <p className="mt-1 text-xs opacity-75">Palantir Anomaly Radar + 1-klik hisobot</p>
          </div>
          <button
            onClick={() =>
              runAction("/api/v1/enterprise/executive-briefing", {
                organization: "O'zbekiston Qishloq Xo'jaligi Vazirligi",
                region: "Farg'ona viloyati",
              })
            }
            disabled={loading}
            className="mt-5 rounded-xl py-2.5 text-xs font-bold"
            style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-ink)" }}
          >
            Hisobot Generatsiya Qilish
          </button>
        </div>
      </div>

      {output && (
        <div className="surface-card rounded-2xl p-5">
          <pre className="font-mono-num max-h-80 overflow-auto text-xs opacity-90">
            {JSON.stringify(output, null, 2)}
          </pre>
        </div>
      )}
    </main>
  );
}
