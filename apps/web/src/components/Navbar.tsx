"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Globe, Layers, MessageSquare, LayoutDashboard, Home } from "lucide-react";
import { LOCALE_LABELS, Locale } from "@/lib/i18n";
import { useLocale } from "@/components/LocaleProvider";
import { CommandPalette } from "@/components/CommandPalette";

export function Navbar() {
  const pathname = usePathname();
  const { locale, setLocale, t } = useLocale();

  const links = [
    { href: "/", label: t.nav.home, icon: Home },
    { href: "/dashboard", label: t.nav.dashboard, icon: LayoutDashboard },
    { href: "/map", label: t.nav.map, icon: Layers },
    { href: "/ai-chat", label: t.nav.aiChat, icon: MessageSquare },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-emerald-900/70 bg-[#06110d]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 font-black text-emerald-950">
            TM
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-white">
              TERRA-MIND <span className="text-emerald-400">AGRO-OS</span>
            </p>
            <p className="text-[10px] uppercase tracking-wider text-emerald-400/80">
              {t.brandTag}
            </p>
          </div>
        </Link>

        <nav className="flex flex-wrap items-center gap-1.5">
          {links.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                  active
                    ? "bg-emerald-500 text-emerald-950"
                    : "text-emerald-200 hover:bg-emerald-950 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <CommandPalette />
          <div className="flex items-center gap-1 rounded-xl border border-emerald-800/80 bg-emerald-950/60 p-1">
            <Globe className="mx-1.5 h-3.5 w-3.5 text-emerald-400" />
            {(Object.keys(LOCALE_LABELS) as Locale[]).map((code) => (
              <button
                key={code}
                onClick={() => setLocale(code)}
                className={`rounded-lg px-2 py-1 text-xs font-semibold transition ${
                  locale === code
                    ? "bg-emerald-500 text-emerald-950"
                    : "text-emerald-300 hover:text-white"
                }`}
              >
                {LOCALE_LABELS[code]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
