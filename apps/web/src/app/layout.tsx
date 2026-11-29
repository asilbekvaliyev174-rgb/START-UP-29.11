import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TERRA-MIND AI (AGRO-OS GLOBAL)",
  description: "Geo-Financial Digital Twin for Farmers (SaaS) & Ministry of Agriculture (GovTech)",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
