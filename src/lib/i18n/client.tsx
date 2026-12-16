"use client";

import { createContext, useContext, useMemo } from "react";
import { formatPrix, type Locale } from "./config";
import { traduire, type Cle } from "./messages";

const LocaleContext = createContext<Locale>("fr");

export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useI18n() {
  const locale = useContext(LocaleContext);
  return useMemo(
    () => ({
      locale,
      t: (cle: Cle, vars?: Record<string, string | number>) => traduire(locale, cle, vars),
      prix: (montantEur: number) => formatPrix(montantEur, locale),
    }),
    [locale]
  );
}
