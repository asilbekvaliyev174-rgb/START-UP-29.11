"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Download,
  Landmark,
  ShieldCheck,
  Umbrella,
} from "lucide-react";
import {
  computeAgriCreditScore,
  computeParametricClaim,
  NATIONAL_FOOD_BALANCE,
  REGIONAL_AUDITS,
  type InsurancePerilId,
} from "@/lib/b2gB2fExecutive";

type TabMode = "b2g" | "b2f" | "e2e";

export default function ExecutiveCommandCenterPage() {
  const [tab, setTab] = useState<TabMode>("b2g");

  // B2F Credit Score state
  const [ndviStability, setNdviStability] = useState<number>(84);
  const [waterSecurity, setWaterSecurity] = useState<number>(88);
  const [discipline, setDiscipline] = useState<number>(82);
  const [expectedHarvestUsd, setExpectedHarvestUsd] = useState<number>(420000);
  const [requestedLoanUsd, setRequestedLoanUsd] = useState<number>(180000);

  // B2F Parametric Insurance state
  const [peril, setPeril] = useState<InsurancePerilId>("drought");
  const [insuredSumUsd, setInsuredSumUsd] = useState<number>(250000);
  const [indexDropPct, setIndexDropPct] = useState<number>(28);
  const [deductiblePct, setDeductiblePct] = useState<number>(10);

  const credit = computeAgriCreditScore({
    ndviStabilityPct: ndviStability,
    waterSecurityPct: waterSecurity,
    disciplinePct: discipline,
    expectedHarvestUsd,
    requestedLoanUsd,
  });

  const claim = computeParametricClaim({
    peril,
    insuredSumUsd,
    indexDropPct,
    deductiblePct,
  });

  const totalPlannedHa = REGIONAL_AUDITS.reduce((s, r) => s + r.plannedHa, 0);
  const totalFactHa = REGIONAL_AUDITS.reduce((s, r) => s + r.factHa, 0);
  const totalGapHa = totalPlannedHa - totalFactHa;
  const totalSubsidyBln = REGIONAL_AUDITS.reduce((s, r) => s + r.subsidyBlnUzs, 0);
  const verifiedSubsidyBln = Number(
    REGIONAL_AUDITS.reduce((s, r) => s + r.subsidyBlnUzs * (r.subsidyVerifiedPct / 100), 0).toFixed(1)
  );
  const flaggedSubsidyBln = Number((totalSubsidyBln - verifiedSubsidyBln).toFixed(1));
  const redZones = REGIONAL_AUDITS.filter((r) => r.riskTier === "QIZIL");

  function downloadExecutiveBriefing() {
    const lines = [
      "TERRA-MIND AI (AGRO-OS) — VAZIRLIK (B2G) VA BANK/SUG'URTA (B2F) BRIFINGI",
      "========================================================================",
      `Oziq-ovqat xavfsizligi indeksi: 86.4 / 100`,
      `Jami reja maydoni: ${totalPlannedHa.toLocaleString()} ga | Sentinel-2 fakt: ${totalFactHa.toLocaleString()} ga`,
      `Aniqlangan nomuvofiqlik ("pripiska" auditi): ${totalGapHa.toLocaleString()} ga`,
      `Davlat subsidiyalari: ${totalSubsidyBln.toFixed(1)} mlrd so'm | Kosmosdan tasdiqlangan: ${verifiedSubsidyBln} mlrd | Tekshiruvda: ${flaggedSubsidyBln} mlrd`,
      `Qizil xavf hududlari (${redZones.length} ta): ${redZones.map((z) => z.region).join(", ")}`,
      "",
      "B2F BANK AGRI-CREDIT SCORE NAMUNASI:",
      `- Reyting: ${credit.score} / 100 (${credit.grade}) | Qaror: ${credit.decision}`,
      `- Tavsiya etilgan stavka: ${credit.ratePct}% | Maksimal limit: $${credit.maxLimitUsd.toLocaleString()}`,
      "",
      "B2F PARAMETRIK SUG'URTA NAMUNASI:",
      `- Xavf turi: ${peril.toUpperCase()} | Indeks pasayishi: ${indexDropPct}% (Franshiza: ${deductiblePct}%)`,
      `- Avtomatik to'lov: $${claim.payoutUsd.toLocaleString()} | Tasdiq xeshi: ${claim.proofHash}`,
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "TERRA_MIND_VAZIRLIK_EXECUTIVE_BRIFING.txt";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Executive Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-500">
            <Landmark className="h-3.5 w-3.5" />
            <span>6-BOSQICH • EXECUTIVE COMMAND CENTER (B2G + B2F)</span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight md:text-3xl">
            Vazirlik (B2G) hamda Bank va Agro-Sug‘urta (B2F) Strategik Markazi
          </h1>
          <p className="mt-1 text-xs opacity-70">
            Satellogic GovTech + World Bank / FAO Agri-Monitoring 1:1 • Kosmik ekin auditi, Subsidiya ROI, 0–100 Bank skoringi va Parametrik sug‘urta
          </p>
        </div>

        <button
          onClick={downloadExecutiveBriefing}
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
          style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-ink)" }}
        >
          <Download className="h-4 w-4" />
          <span>Vazirlik Brifingini Yuklab Olish</span>
        </button>
      </div>

      {/* Mode Switcher Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "b2g", label: "1. Vazirlik & Hokimlik (B2G)", icon: Landmark },
          { id: "b2f", label: "2. Bank Skoringi & Sug‘urta (B2F)", icon: Building2 },
          { id: "e2e", label: "3. Barcha 6 Modul Integratsiyasi (E2E)", icon: ShieldCheck },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id as TabMode)}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition ${
              tab === id
                ? "border-emerald-500 bg-emerald-500 text-emerald-950"
                : "surface-card opacity-85 hover:opacity-100"
            }`}
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: B2G MINISTRY & REGIONAL AUDIT */}
      {tab === "b2g" && (
        <div className="space-y-6">
          {/* Top 4 National KPIs */}
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="surface-card rounded-2xl p-5">
              <p className="text-xs opacity-70">Oziq-Ovqat Xavfsizligi Indeksi</p>
              <p className="font-mono-num mt-2 text-2xl font-extrabold text-emerald-500">86.4 / 100</p>
              <p className="mt-1 text-xs opacity-70">FAO / World Bank milliy standarti</p>
            </div>
            <div className="surface-card rounded-2xl p-5">
              <p className="text-xs opacity-70">Reja vs Kosmik Fakt Auditi</p>
              <p className="font-mono-num mt-2 text-2xl font-extrabold">
                {(totalFactHa / 1000).toFixed(1)} ming ga
              </p>
              <p className="font-mono-num mt-1 text-xs text-amber-500">
                Aniqlangan farq: -{totalGapHa.toLocaleString()} ga
              </p>
            </div>
            <div className="surface-card rounded-2xl p-5">
              <p className="text-xs opacity-70">Subsidiya ROI (Proof-of-Work)</p>
              <p className="font-mono-num mt-2 text-2xl font-extrabold text-emerald-500">
                {verifiedSubsidyBln} mlrd
              </p>
              <p className="font-mono-num mt-1 text-xs opacity-70">
                Tekshiruvda (Risk): <b className="text-rose-500">{flaggedSubsidyBln} mlrd so‘m</b>
              </p>
            </div>
            <div className="surface-card rounded-2xl p-5">
              <p className="text-xs opacity-70">“Qizil Hududlar” (Suv & Kasallik)</p>
              <p className="font-mono-num mt-2 text-2xl font-extrabold text-rose-500">
                {redZones.length} ta viloyat
              </p>
              <p className="mt-1 text-xs opacity-70">Buxoro, Qashqadaryo, Xorazm</p>
            </div>
          </section>

          {/* Regional Plan vs Fact + Subsidy ROI + Risk Zones Table */}
          <section className="surface-card rounded-2xl p-5">
            <div className="mb-4">
              <h2 className="text-base font-bold">
                Viloyatlar Kesimida Kosmik Ekin Auditi, Subsidiya ROI va “Qizil Hududlar” Reytingi
              </h2>
              <p className="text-xs opacity-70">
                Qog‘ozdagi reja vs Sentinel-2 haqiqiy ekilgan maydon, suv tanqisligi, subsidiya samaradorligi (NDVI o‘sishi)
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b opacity-70" style={{ borderColor: "var(--border-hairline)" }}>
                  <tr>
                    <th className="py-2.5 pr-4">Viloyat</th>
                    <th className="py-2.5 pr-4">Reja / Fakt (ga)</th>
                    <th className="py-2.5 pr-4">Farq</th>
                    <th className="py-2.5 pr-4">Suv Tanqisligi</th>
                    <th className="py-2.5 pr-4">Subsidiya Tasdig‘i</th>
                    <th className="py-2.5 pr-4">NDVI O‘sishi (ROI)</th>
                    <th className="py-2.5">Xavf Darajasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--border-hairline)" }}>
                  {REGIONAL_AUDITS.map((r) => (
                    <tr key={r.region} className="hover:bg-emerald-500/5">
                      <td className="py-3 pr-4 font-bold">{r.region}</td>
                      <td className="font-mono-num py-3 pr-4">
                        {r.plannedHa.toLocaleString()} / <b>{r.factHa.toLocaleString()}</b>
                      </td>
                      <td className="font-mono-num py-3 pr-4 font-bold text-amber-500">
                        {r.discrepancyPct}%
                      </td>
                      <td className="font-mono-num py-3 pr-4">{r.waterDeficitPct}%</td>
                      <td className="font-mono-num py-3 pr-4">
                        {r.subsidyVerifiedPct}% <span className="opacity-60">({r.subsidyBlnUzs} mlrd)</span>
                      </td>
                      <td className="font-mono-num py-3 pr-4 font-bold text-emerald-500">
                        +{r.ndviGrowthPct}%
                      </td>
                      <td className="py-3">
                        <span
                          className={`rounded-md px-2.5 py-1 text-[10px] font-bold ${
                            r.riskTier === "QIZIL"
                              ? "bg-rose-500/20 text-rose-500"
                              : r.riskTier === "SARIQ"
                                ? "bg-amber-500/20 text-amber-500"
                                : "bg-emerald-500/15 text-emerald-500"
                          }`}
                        >
                          {r.riskTier}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* National Food Balance */}
          <section className="surface-card rounded-2xl p-5">
            <h2 className="mb-4 text-base font-bold">
              Respublika Yalpi Hosil Balansi va 60-Kunlik Oziq-Ovqat Radari
            </h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {NATIONAL_FOOD_BALANCE.map((item) => (
                <div
                  key={item.crop}
                  className="rounded-xl border p-4 text-xs"
                  style={{ borderColor: "var(--border-hairline)" }}
                >
                  <p className="font-bold">{item.crop}</p>
                  <p className="font-mono-num mt-2 text-lg font-extrabold text-emerald-500">
                    {(item.forecastTons / 1_000_000).toFixed(2)} mln t
                  </p>
                  <p className="font-mono-num text-[11px] opacity-65">
                    Ehtiyoj: {(item.nationalNeedTons / 1_000_000).toFixed(2)} mln t ({item.balancePct}%)
                  </p>
                  <p
                    className={`mt-2 text-[11px] font-bold ${
                      item.status === "DEFICIT" ? "text-rose-500" : "text-emerald-500"
                    }`}
                  >
                    {item.signal}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: B2F BANK AGRI-CREDIT SCORE (0-100) & PARAMETRIC INSURANCE */}
      {tab === "b2f" && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Bank Agri-Credit Score (0-100) */}
          <section className="surface-card space-y-4 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-emerald-500" />
                <div>
                  <h2 className="text-base font-bold">Bank Agri-Credit Score (0–100 ball)</h2>
                  <p className="text-xs opacity-70">3 yillik NDVI, suv ta’minoti, intizom va DSCR skoringi</p>
                </div>
              </div>
              <div className="font-mono-num text-right">
                <p className="text-2xl font-extrabold text-emerald-500">{credit.score} / 100</p>
                <p className="text-xs font-bold">{credit.grade}</p>
              </div>
            </div>

            <div className="space-y-3">
              {[
                { label: "3 yillik NDVI barqarorligi (35%)", val: `${ndviStability}%`, min: 30, max: 100, step: 1, num: ndviStability, set: setNdviStability },
                { label: "Suv ta’minoti ishonchliligi (25%)", val: `${waterSecurity}%`, min: 30, max: 100, step: 1, num: waterSecurity, set: setWaterSecurity },
                { label: "Agrotexnik / VRA intizomi (20%)", val: `${discipline}%`, min: 30, max: 100, step: 1, num: discipline, set: setDiscipline },
                { label: "Kutilayotgan hosil qiymati ($)", val: `$${expectedHarvestUsd.toLocaleString()}`, min: 80000, max: 1000000, step: 20000, num: expectedHarvestUsd, set: setExpectedHarvestUsd },
                { label: "So‘ralayotgan kredit summasi ($)", val: `$${requestedLoanUsd.toLocaleString()}`, min: 30000, max: 600000, step: 10000, num: requestedLoanUsd, set: setRequestedLoanUsd },
              ].map((c) => (
                <div key={c.label}>
                  <div className="flex justify-between text-xs">
                    <span className="opacity-75">{c.label}</span>
                    <span className="font-mono-num font-bold text-emerald-500">{c.val}</span>
                  </div>
                  <input
                    type="range"
                    min={c.min}
                    max={c.max}
                    step={c.step}
                    value={c.num}
                    onChange={(e) => c.set(Number(e.target.value))}
                    className="mt-1 w-full accent-emerald-500"
                  />
                </div>
              ))}
            </div>

            <div
              className={`rounded-xl border p-4 text-xs ${
                credit.approved ? "border-emerald-500/40 bg-emerald-500/10" : "border-amber-500/40 bg-amber-500/10"
              }`}
            >
              <p className="font-extrabold">{credit.decision}</p>
              <div className="font-mono-num mt-2 grid grid-cols-3 gap-2">
                <div>
                  <p className="opacity-70">Stavka</p>
                  <p className="text-sm font-bold">{credit.ratePct}%</p>
                </div>
                <div>
                  <p className="opacity-70">Maks Limit</p>
                  <p className="text-sm font-bold">${credit.maxLimitUsd.toLocaleString()}</p>
                </div>
                <div>
                  <p className="opacity-70">NPL Xavfi</p>
                  <p className="text-sm font-bold">{credit.nplPct}%</p>
                </div>
              </div>
            </div>
          </section>

          {/* Parametric Agro-Insurance Calculator */}
          <section className="surface-card space-y-4 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Umbrella className="h-5 w-5 text-sky-400" />
                <div>
                  <h2 className="text-base font-bold">Parametrik Agro-Sug‘urta Kalkulyatori</h2>
                  <p className="text-xs opacity-70">Sun’iy yo‘ldosh indekslari orqali mustaqil zarar to‘lovi</p>
                </div>
              </div>
              <span className="font-mono-num rounded-lg bg-sky-500/15 px-2.5 py-1 text-xs font-bold text-sky-400">
                -70% audit xarajati
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "drought", label: "Qurg‘oqchilik (NDVI)" },
                { id: "frost", label: "Sovuq urishi (-3°C)" },
                { id: "outbreak", label: "Epidemik kasallik" },
              ].map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPeril(p.id as InsurancePerilId)}
                  className={`rounded-xl border py-2 text-xs font-bold transition ${
                    peril === p.id ? "border-sky-400 bg-sky-500/15 text-sky-400" : "opacity-75"
                  }`}
                  style={{ borderColor: peril === p.id ? undefined : "var(--border-hairline)" }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {[
                { label: "Sug‘urta polisi summasi ($)", val: `$${insuredSumUsd.toLocaleString()}`, min: 25000, max: 1000000, step: 25000, num: insuredSumUsd, set: setInsuredSumUsd },
                { label: "Kosmosdan tasdiqlangan indeks pasayishi (%)", val: `${indexDropPct}%`, min: 0, max: 70, step: 1, num: indexDropPct, set: setIndexDropPct },
                { label: "Franshiza chegarasi (Deductible %)", val: `${deductiblePct}%`, min: 5, max: 25, step: 1, num: deductiblePct, set: setDeductiblePct },
              ].map((c) => (
                <div key={c.label}>
                  <div className="flex justify-between text-xs">
                    <span className="opacity-75">{c.label}</span>
                    <span className="font-mono-num font-bold text-sky-400">{c.val}</span>
                  </div>
                  <input
                    type="range"
                    min={c.min}
                    max={c.max}
                    step={c.step}
                    value={c.num}
                    onChange={(e) => c.set(Number(e.target.value))}
                    className="mt-1 w-full accent-sky-500"
                  />
                </div>
              ))}
            </div>

            <div
              className={`rounded-xl border p-4 text-xs ${
                claim.triggerMet ? "border-sky-400/50 bg-sky-500/10" : "border-slate-500/30 bg-slate-500/5"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold">
                  {claim.triggerMet ? "PARAMETRIK TRIGGER TASDIQLANDI" : "TRIGGER ISHGA TUSHMADI"}
                </span>
                <span className="font-mono-num text-xl font-extrabold text-emerald-500">
                  ${claim.payoutUsd.toLocaleString()}
                </span>
              </div>
              <p className="mt-1.5 opacity-80">
                To‘lanadigan zarar ulushi: <b>{claim.payablePct}%</b> • SLA: <b>{claim.sla}</b>
              </p>
              <p className="font-mono-num mt-1 text-[11px] opacity-65">
                Kosmik tasdiq xeshi: {claim.proofHash}
              </p>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: FULL 6-STAGE END-TO-END INTEGRATION MATRIX */}
      {tab === "e2e" && (
        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[
            {
              stage: "1-Bosqich",
              title: "Enterprise NVIDIA NIM Hub & Arxitektura",
              desc: "5 ta NVIDIA NIM ustuni (Nemotron LLM, Super-VL, NeMo Retriever, Earth2Studio, cuOpt) + dual-key failover.",
              href: "/dashboard",
            },
            {
              stage: "2-Bosqich",
              title: "Sun’iy Yo‘ldosh Geo-Analitikasi (FieldView / OneSoil)",
              desc: "MapLibre GL JS, GeoJSON/Shapefile, Sentinel-2 5 indeks (NDVI/NDWI/NDRE/SAVI/EVI), VRA ISOXML va 4 yillik tarix.",
              href: "/map",
            },
            {
              stage: "3-Bosqich",
              title: "AI Fitopatologiya & Outbreak Radar (Taranis)",
              desc: "NVIDIA VLM + ExG barg diagnostikasi, FAO EIL/ET formulasi, Stockholm/EU MRL protokol va Outbreak Heatmap.",
              href: "/phytopathology",
            },
            {
              stage: "4-Bosqich",
              title: "Aqlli Sug‘orish & Iqlim Qalqoni (CropX / Earth2Studio)",
              desc: "FAO-56 ETc suv normasi (m³/ga), EC sho‘r yuvish, 72-soatlik sovuq/garmsel ogohlantirishi va SIU kvotalari.",
              href: "/hydrology",
            },
            {
              stage: "5-Bosqich",
              title: "Hosil Prognozi, RAG Agronom & Logistika (Indigo / cuOpt)",
              desc: "93.4% aniqlikdagi hosil prognozi, manbali QXV/FAO RAG va 2-opt geodezik texnika marshrutizatsiyasi.",
              href: "/yield-logistics",
            },
            {
              stage: "6-Bosqich",
              title: "Vazirlik (B2G) & Bank/Sug‘urta (B2F) Markazi",
              desc: "Kosmik reja-fakt auditi, subsidiya ROI, 0–100 Bank Agri-Credit Score va 24-soatlik parametrik sug‘urta.",
              href: "/ministry-demo",
            },
          ].map((m) => (
            <Link
              key={m.stage}
              href={m.href}
              className="surface-card group flex flex-col justify-between rounded-2xl p-5 transition hover:border-emerald-500/60"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-500">
                    {m.stage}
                  </span>
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                </div>
                <h3 className="mt-3 text-sm font-bold">{m.title}</h3>
                <p className="mt-1.5 text-xs opacity-75">{m.desc}</p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-emerald-500 group-hover:translate-x-1 transition">
                <span>Modulni ochish</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </Link>
          ))}
        </section>
      )}
    </main>
  );
}
