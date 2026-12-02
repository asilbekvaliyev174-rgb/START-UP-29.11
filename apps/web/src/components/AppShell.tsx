"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Bot,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Globe,
  Landmark,
  LayoutDashboard,
  Map,
  Microscope,
  Moon,
  Store,
  Sun,
  SunMedium,
  Truck,
  Wallet,
} from "lucide-react";
import { LOCALE_LABELS, Locale } from "@/lib/i18n";
import { useLocale } from "@/components/LocaleProvider";
import { ThemeMode, useDesignSystem } from "@/components/Providers";
import { CommandPalette } from "@/components/CommandPalette";

const SIDEBAR_ITEMS = [
  { href: "/dashboard", label: "Boshqaruv Markazi", icon: LayoutDashboard },
  { href: "/map", label: "Raqamli Dala (GIS)", icon: Map },
  { href: "/phytopathology", label: "AI Fitopatologiya", icon: Microscope },
  { href: "/hydrology", label: "Aqlli Sug‘orish & Iqlim", icon: Droplets },
  { href: "/yield-logistics", label: "Hosil & Logistika", icon: Truck },
  { href: "/ai-chat", label: "AI Agronom & Kengash", icon: Bot },
  { href: "/finance", label: "Agro-Moliya & Subsidiya", icon: Wallet },
  { href: "/market", label: "Agro-Birja & Eksport", icon: Store },
];

const REGIONS = [
  "Oltiariq tumani (Farg‘ona)",
  "Quva tumani (Farg‘ona)",
  "Sirdaryo klasteri",
  "Respublika (Vazirlik)",
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const { locale, setLocale } = useLocale();
  const { theme, setTheme, region, setRegion } = useDesignSystem();

  const isLanding = pathname === "/";
  if (isLanding) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen w-full">
      {/* Collapsible Sidebar (240px / 64px) — Hidden on public Landing Page */}
      {!isLanding && (
        <aside
          className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r transition-all duration-200 md:flex ${
            collapsed ? "w-16" : "w-60"
          }`}
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-hairline)",
          }}
        >
          <div
            className="flex h-14 items-center justify-between border-b px-3.5"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-black"
                style={{
                  backgroundColor: "var(--accent-primary)",
                  color: "var(--accent-ink)",
                }}
              >
                TM
              </div>
              {!collapsed && (
                <span className="truncate text-sm font-bold tracking-tight">
                  TERRA-MIND AI
                </span>
              )}
            </Link>
            <button
              onClick={() => setCollapsed((v) => !v)}
              className="rounded-lg p-1 opacity-70 hover:opacity-100"
              aria-label="Toggle sidebar"
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          </div>

          <nav className="flex-1 space-y-1 p-2.5">
            {SIDEBAR_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  title={label}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition"
                  style={
                    active
                      ? {
                          backgroundColor: "var(--accent-primary)",
                          color: "var(--accent-ink)",
                          fontWeight: 700,
                        }
                      : { color: "var(--text-secondary)" }
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{label}</span>}
                </Link>
              );
            })}
          </nav>

          {!collapsed && (
            <div
              className="m-3 rounded-xl border p-3 text-[11px]"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-elevated)",
                color: "var(--text-secondary)",
              }}
            >
              <div className="flex items-center gap-1.5 font-semibold" style={{ color: "var(--text-primary)" }}>
                <Landmark className="h-3.5 w-3.5 text-emerald-500" />
                <span>AGRO-OS v1.0</span>
              </div>
              <p className="mt-1">NVIDIA Nemotron + Sentinel-2</p>
            </div>
          )}
        </aside>
      )}

      {/* Main Column with Exact 56px Top Bar */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b px-4 md:px-6"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-hairline)",
          }}
        >
          <div className="flex items-center gap-3">
            {isLanding && (
              <Link href="/" className="flex items-center gap-2">
                <div
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-black"
                  style={{
                    backgroundColor: "var(--accent-primary)",
                    color: "var(--accent-ink)",
                  }}
                >
                  TM
                </div>
                <span className="text-sm font-bold tracking-tight">TERRA-MIND AI</span>
              </Link>
            )}
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="rounded-lg border px-2.5 py-1.5 text-xs font-medium outline-none"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-hairline)",
                color: "var(--text-primary)",
              }}
            >
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/ministry-demo"
              className="hidden items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition lg:flex"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-ink)",
              }}
            >
              <Landmark className="h-3.5 w-3.5" />
              <span>Vazirlik Taqdimoti (GovTech Demo)</span>
            </Link>
            <CommandPalette />

            {/* 3-Mode Theme Switcher: Dark / Light / High-Contrast Daylight */}
            <div
              className="flex items-center rounded-lg border p-0.5"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-elevated)",
              }}
            >
              {(
                [
                  ["light", Sun, "Yorug‘"],
                  ["dark", Moon, "Tungi"],
                  ["daylight", SunMedium, "Quyosh (Yuqori kontrast)"],
                ] as [ThemeMode, typeof Sun, string][]
              ).map(([m, Icon, title]) => (
                <button
                  key={m}
                  onClick={() => setTheme(m)}
                  title={title}
                  className="rounded-md p-1.5 transition"
                  style={
                    theme === m
                      ? { backgroundColor: "var(--accent-primary)", color: "var(--accent-ink)" }
                      : { color: "var(--text-secondary)" }
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>

            {/* Language Switcher */}
            <div
              className="hidden items-center gap-0.5 rounded-lg border p-0.5 sm:flex"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--bg-elevated)",
              }}
            >
              <Globe className="mx-1 h-3.5 w-3.5 opacity-60" />
              {(Object.keys(LOCALE_LABELS) as Locale[]).map((code) => (
                <button
                  key={code}
                  onClick={() => setLocale(code)}
                  className="rounded-md px-1.5 py-1 text-[11px] font-semibold"
                  style={
                    locale === code
                      ? { backgroundColor: "var(--accent-primary)", color: "var(--accent-ink)" }
                      : { color: "var(--text-secondary)" }
                  }
                >
                  {LOCALE_LABELS[code]}
                </button>
              ))}
            </div>

            <Link
              href="/dashboard"
              title="Jonli bildirishnomalar"
              className="relative rounded-lg border p-1.5"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <Bell className="h-4 w-4" />
              <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-emerald-500" />
            </Link>
          </div>
        </header>

        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}
