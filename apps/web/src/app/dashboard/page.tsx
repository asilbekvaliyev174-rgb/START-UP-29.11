"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  Droplets,
  Landmark,
  Map,
  Microscope,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useDesignSystem } from "@/components/Providers";

const YieldTrendChart = dynamic(() => import("@/components/YieldTrendChart"), {
  ssr: false,
  loading: () => <div className="skeleton-shimmer h-64 w-full rounded-xl" />,
});

const MODULES = [
  {
    href: "/map",
    badge: "2-Bosqich • FieldView / OneSoil",
    title: "Sun’iy Yo‘ldosh GIS & VRA",
    desc: "MapLibre GL JS, GeoJSON/Shapefile, Sentinel-2 NDVI/NDWI/NDRE/SAVI/EVI va 4 yillik tarix.",
    icon: Map,
  },
  {
    href: "/phytopathology",
    badge: "3-Bosqich • Taranis VLM",
    title: "AI Fitopatologiya & Outbreak",
    desc: "NVIDIA VLM barg diagnostikasi, FAO EIL/ET formulasi, MRL protokol va epidemiologik xarita.",
    icon: Microscope,
  },
  {
    href: "/hydrology",
    badge: "4-Bosqich • CropX / Earth2Studio",
    title: "Aqlli Sug‘orish & Iqlim",
    desc: "FAO-56 ETc suv normasi (m³/ga), 72-soatlik sovuq/garmsel ogohlantirishi va SIU kvotalari.",
    icon: Droplets,
  },
  {
    href: "/yield-logistics",
    badge: "5-Bosqich • Indigo / cuOpt",
    title: "Hosil Prognozi, RAG & Logistika",
    desc: "93.4% aniqlikdagi hosil prognozi, manbali QXV/FAO RAG va NVIDIA cuOpt 2-opt marshrutizatsiya.",
    icon: Truck,
  },
  {
    href: "/ministry-demo",
    badge: "6-Bosqich • B2G & B2F",
    title: "Vazirlik, Bank & Sug‘urta",
    desc: "Kosmik reja-fakt auditi, subsidiya ROI, 0–100 Bank Agri-Credit Score va parametrik sug‘urta.",
    icon: Landmark,
  },
];

export default function EnterpriseCommandDashboardPage() {
  const { region } = useDesignSystem();

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-500">
            TERRA-MIND AI Enterprise OS • {region}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight">
            Yagona Agro-Intellekt Boshqaruv Markazi (6-Bosqichli E2E Tizim)
          </h1>
        </div>
        <Link
          href="/ministry-demo"
          className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold"
          style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-ink)" }}
        >
          <Landmark className="h-4 w-4" />
          <span>Vazirlik & Bank (B2G/B2F) Markazi</span>
        </Link>
      </div>

      {/* Top 4 Executive KPIs */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Suv Tejalishi (FAO-56)", "18.5 – 25%", "Egatlashga nisbatan + SIU nazorat"],
          ["O‘g‘it & Yoqilg‘i Tejami", "-15% / -23%", "OneSoil VRA + NVIDIA cuOpt VRP"],
          ["Bank Agri-Credit Score", "84.2 / 100", "AA reyting • Imtiyozli 16% kredit"],
          ["Subsidiya Anti-Fraud ROI", "94.2% tasdiq", "Sentinel-2 Proof-of-Work auditi"],
        ].map(([label, metric, sub]) => (
          <div key={label} className="surface-card rounded-2xl p-5">
            <p className="text-xs opacity-70">{label}</p>
            <p className="font-mono-num mt-2 text-2xl font-extrabold text-emerald-500">{metric}</p>
            <p className="mt-1 text-xs opacity-70">{sub}</p>
          </div>
        ))}
      </section>

      {/* Live 5-Pillar Enterprise Modules Launcher */}
      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {MODULES.map(({ href, badge, title, desc, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="surface-card group flex flex-col justify-between rounded-2xl p-5 transition hover:border-emerald-500/60"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-500">
                  {badge}
                </span>
                <Icon className="h-4 w-4 text-emerald-500" />
              </div>
              <h2 className="mt-3 text-sm font-bold">{title}</h2>
              <p className="mt-1 text-xs opacity-75">{desc}</p>
            </div>
            <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-emerald-500 transition group-hover:translate-x-1">
              <span>Ishga tushirish</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>
        ))}

        <div className="surface-card flex flex-col justify-between rounded-2xl border-emerald-500/30 bg-emerald-500/5 p-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-500">
              <ShieldCheck className="h-4 w-4" />
              <span>NVIDIA NIM 5-Ustunli Yadro</span>
            </div>
            <p className="mt-2 text-xs opacity-80">
              Nemotron-3-Ultra, Nemotron-3.5-Super-VL, NeMo Retriever RAG, Earth2Studio va cuOpt yagona API Gateway’da birlashtirilgan.
            </p>
          </div>
          <p className="font-mono-num mt-4 text-[11px] font-bold text-emerald-500">
            STATUS: 100% PRODUCTION READY
          </p>
        </div>
      </section>

      {/* Retina Recharts Profit Simulation */}
      <section className="surface-card rounded-2xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold">Klaster Sof Foyda Dinamikasi (Pareto Simulyatsiya)</h2>
            <p className="text-xs opacity-65">Aniq dehqonchilik + suv va yoqilg‘i tejamkorligi samarasi</p>
          </div>
          <span className="font-mono-num text-xs font-semibold text-emerald-500">+44.4% o‘sish</span>
        </div>
        <YieldTrendChart />
      </section>
    </main>
  );
}
