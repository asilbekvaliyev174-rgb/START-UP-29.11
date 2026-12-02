"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

const COMMANDS = [
  { label: "Bosh sahifa (Global SaaS & Tariflar)", href: "/", tag: "Sahifa" },
  { label: "4-Rolli Enterprise & GovTech Dashboard", href: "/dashboard", tag: "Panel" },
  { label: "Interaktiv GIS Xarita (Sentinel-2 & VRA)", href: "/map", tag: "GIS" },
  { label: "AI Fitopatologiya & Outbreak Radar (Taranis VLM)", href: "/phytopathology", tag: "VLM" },
  { label: "Aqlli Sug‘orish & Iqlim (CropX / Earth2Studio)", href: "/hydrology", tag: "Suv" },
  { label: "Hosil Prognozi, RAG Agronom & cuOpt Logistika", href: "/yield-logistics", tag: "cuOpt" },
  { label: "AI Agronom & Moliya Chat (NVIDIA Nemotron)", href: "/ai-chat", tag: "AI" },
  { label: "Agent_Satellite_Geo — Suv & O‘g‘it me'yori", href: "/ai-chat", tag: "Agent" },
  { label: "Agent_Agro_Financier — Agro-Moliya & Subsidiya Avtopiloti", href: "/dashboard", tag: "Moliya" },
  { label: "Palantir Anomaly Radar & Executive Briefing", href: "/dashboard", tag: "GovTech" },
  { label: "John Deere / ISOXML VRA Retsept Xaritasi", href: "/map", tag: "VRA" },
];

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filtered = COMMANDS.filter((c) =>
    c.label.toLowerCase().includes(query.toLowerCase()) ||
    c.tag.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-xl border border-emerald-800/80 bg-emerald-950/60 px-3 py-1.5 text-xs text-emerald-300 hover:border-emerald-500 hover:text-white"
        title="Command Palette (Ctrl+K)"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Qidirish...</span>
        <kbd className="rounded bg-emerald-900/80 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200">
          Ctrl+K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-24 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl border border-emerald-700/80 bg-[#071611] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Dala, agent, hisobot yoki sahifa nomini yozing..."
              className="w-full rounded-xl border border-emerald-800 bg-black/40 px-4 py-2.5 text-sm text-white placeholder:text-emerald-300/40 focus:border-emerald-400 focus:outline-none"
            />
            <div className="mt-3 max-h-72 space-y-1 overflow-y-auto">
              {filtered.map((item) => (
                <button
                  key={item.label}
                  onClick={() => {
                    setOpen(false);
                    router.push(item.href);
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs text-emerald-100 hover:bg-emerald-900/60"
                >
                  <span>{item.label}</span>
                  <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    {item.tag}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
