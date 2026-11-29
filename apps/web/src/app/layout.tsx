import type { Metadata } from "next";
import "./globals.css";
import { LocaleProvider } from "@/components/LocaleProvider";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "TERRA-MIND AI (AGRO-OS GLOBAL) — Geo-Financial Digital Twin",
  description:
    "Multi-tenant Global SaaS & GovTech Agriculture Operating System powered by NVIDIA Nemotron & ESA Sentinel-2",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz">
      <body className="antialiased">
        <LocaleProvider>
          <Navbar />
          {children}
        </LocaleProvider>
      </body>
    </html>
  );
}
