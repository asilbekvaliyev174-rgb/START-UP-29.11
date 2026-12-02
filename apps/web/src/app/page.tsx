"use client";

import Link from "next/link";
import { Check, Satellite, ShieldCheck, Landmark, Sprout, Banknote, Beef } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { Badge, Card } from "@/components/ui/primitives";

const PRICING_TIERS = [
  {
    name: "Starter",
    price: "$29 / oy",
    target: "Kichik fermerlar (5–30 ga)",
    features: [
      "Ovozli O‘zbekcha AI Agronom & Dala Jurnali",
      "Sentinel-2 NDVI/NDWI haftalik monitoring",
      "One-Click Davlat Subsidiya tekshiruvi",
      "Group-Buy ulgurji o‘g‘it xaridi",
    ],
    highlighted: false,
  },
  {
    name: "Pro Farm",
    price: "$149 / oy",
    target: "O‘rta fermer & Bog‘/Issiqxona (30–300 ga)",
    features: [
      "Zero-Hardware 10×10m Virtual IoT (Namlik & Sho‘rlanish)",
      "45 kunlik FAO-56 Causal What-If simulyator",
      "Pareto 5-Agent Kengashi + Symbolic Safety Gate",
      "Chorva TMR & Issiqxona VPD/CO₂ moduli",
    ],
    highlighted: true,
  },
  {
    name: "Enterprise Cluster",
    price: "$890 / oy",
    target: "Agro-Klasterlar & Eksportyorlar (300–25 000 ga)",
    features: [
      "Offline Desktop (Tauri + DuckDB + Drone GeoTIFF)",
      "Farm-to-Fork Blockchain/QR Pasport & EU MRL",
      "Verra Carbon Credits + NVIDIA cuOpt Texnika Logistikasi",
      "Dedikatsiyalangan NVIDIA NIM / Brev GPU tezlashtirish",
    ],
    highlighted: false,
  },
  {
    name: "Government",
    price: "Custom SLA",
    target: "Vazirliklar, Hokimiyatlar & Banklar",
    features: [
      "Respublika / Viloyat 3D GIS Oziq-ovqat Xavfsizligi",
      "SIU Suv Limiti & Navbat Adolati + SMS/Telegram",
      "Satellite Proof-of-Work Subsidiya Anti-Fraud Auditi",
      "Bank Agro-Credit Score API & Parametrik Sug‘urta",
    ],
    highlighted: false,
  },
];

export default function GlobalSaaSLandingPage() {
  const { t } = useLocale();

  return (
    <main className="mx-auto max-w-7xl px-6 py-12">
      {/* Hero */}
      <section className="rounded-3xl border border-emerald-800/60 bg-gradient-to-br from-emerald-950/90 via-[#071913] to-[#06110d] p-8 md:p-14">
        <Badge>{t.hero.badge}</Badge>
        <h1 className="mt-5 max-w-4xl text-3xl font-extrabold leading-tight tracking-tight text-white md:text-5xl">
          {t.hero.title}
        </h1>
        <p className="mt-4 max-w-2xl text-base text-emerald-100/80 md:text-lg">
          {t.hero.subtitle}
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/dashboard"
            className="rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-emerald-950 transition hover:bg-emerald-400"
          >
            {t.hero.ctaPrimary}
          </Link>
          <Link
            href="/map"
            className="rounded-xl border border-emerald-700 bg-emerald-950/60 px-6 py-3 text-sm font-semibold text-emerald-100 transition hover:bg-emerald-900/70"
          >
            {t.hero.ctaSecondary}
          </Link>
          <Link
            href="/ai-chat"
            className="rounded-xl border border-emerald-800/80 px-6 py-3 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-950"
          >
            {t.nav.aiChat}
          </Link>
        </div>

        {/* Impact Strip */}
        <div className="mt-10 grid gap-4 border-t border-emerald-800/50 pt-8 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["18.5% – 22%", "Suv resurslari tejalishi (SIU + FAO-56)"],
            ["$750 / ga", "Zero-Hardware Virtual IoT CapEx tejalishi"],
            ["462% ROI", "Pareto 5-Agent Kengashi sof foydasi"],
            ["100% EU MRL", "Symbolic Agro-Safety Guardrail kafolati"],
          ].map(([val, desc]) => (
            <div key={val}>
              <p className="text-2xl font-extrabold text-emerald-400">{val}</p>
              <p className="mt-1 text-xs text-emerald-200/75">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4 Multi-Tenant Roles Overview */}
      <section className="mt-14">
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Landmark, title: t.roles.govtech, desc: "Respublika/viloyat GIS xaritasi, suv balansi, subsidiya auditi va oziq-ovqat xavfsizligi." },
            { icon: Sprout, title: t.roles.farm, desc: "Dala konturlari, live Sentinel-2 NDVI/NDWI/NDRE, texnika GPS va agro-tannarx hisobi." },
            { icon: Beef, title: t.roles.livestock, desc: "Chorva TMR ozuqa kalkulyatori, sut/go‘sht marjasi, issiqxona VPD/CO₂ va sovuq ogohlantirishi." },
            { icon: Banknote, title: t.roles.fintech, desc: "300–950 Bank Agro-Credit Score, parametrik sug‘urta triggeri va B2B eksport birjasi." },
          ].map(({ icon: Icon, title, desc }) => (
            <Card key={title}>
              <Icon className="h-6 w-6 text-emerald-400" />
              <h3 className="mt-3 text-base font-bold text-white">{title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-emerald-100/75">{desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Pricing Tiers */}
      <section className="mt-16">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold text-white md:text-3xl">{t.pricingTitle}</h2>
          <div className="flex items-center gap-2 text-xs text-emerald-300">
            <Satellite className="h-4 w-4" />
            <span>UZ • MENA • EU • USA SaaS Ready</span>
            <ShieldCheck className="ml-2 h-4 w-4" />
            <span>NVIDIA Inception Architecture</span>
          </div>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {PRICING_TIERS.map((tier) => (
            <Card
              key={tier.name}
              className={
                tier.highlighted
                  ? "border-emerald-400 bg-emerald-950/70 ring-1 ring-emerald-400/50"
                  : ""
              }
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-white">{tier.name}</h3>
                {tier.highlighted && <Badge>Eng mashhur</Badge>}
              </div>
              <p className="mt-3 text-3xl font-extrabold text-emerald-400">{tier.price}</p>
              <p className="mt-1 text-xs text-emerald-200/70">{tier.target}</p>
              <ul className="mt-5 space-y-2.5 text-xs text-emerald-100/90">
                {tier.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/dashboard"
                className={`mt-6 block w-full rounded-xl py-2.5 text-center text-xs font-bold transition ${
                  tier.highlighted
                    ? "bg-emerald-500 text-emerald-950 hover:bg-emerald-400"
                    : "border border-emerald-700 text-emerald-100 hover:bg-emerald-900/60"
                }`}
              >
                Boshlash →
              </Link>
            </Card>
          ))}
        </div>
      </section>
    </main>
  );
}
