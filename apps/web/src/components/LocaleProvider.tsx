"use client";

import React, { createContext, useContext, useState } from "react";
import { DICTIONARIES, Dictionary, Locale } from "@/lib/i18n";

interface LocaleContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: Dictionary;
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: "uz",
  setLocale: () => {},
  t: DICTIONARIES.uz,
});

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState<Locale>("uz");
  const t = DICTIONARIES[locale];
  return (
    <LocaleContext.Provider value={{ locale, setLocale, t }}>
      <div dir={t.dir}>{children}</div>
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext);
}
