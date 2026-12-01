"use client";

import React, { createContext, useContext, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LocaleProvider } from "@/components/LocaleProvider";

export type ThemeMode = "dark" | "light" | "daylight";

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (t: ThemeMode) => void;
  region: string;
  setRegion: (r: string) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  setTheme: () => {},
  region: "Oltiariq tumani (Farg‘ona)",
  setRegion: () => {},
});

export function useDesignSystem() {
  return useContext(ThemeContext);
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [region, setRegion] = useState<string>("Oltiariq tumani (Farg‘ona)");

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeContext.Provider value={{ theme, setTheme, region, setRegion }}>
        <div
          data-theme={theme}
          className="min-h-screen transition-colors duration-200"
          style={{
            backgroundColor: "var(--bg-canvas)",
            color: "var(--text-primary)",
          }}
        >
          <LocaleProvider>{children}</LocaleProvider>
        </div>
      </ThemeContext.Provider>
    </QueryClientProvider>
  );
}
