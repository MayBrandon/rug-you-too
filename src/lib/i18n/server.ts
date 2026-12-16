import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE, formatPrix, type Locale } from "./config";
import { traduire, type Cle } from "./messages";

export function getLocale(): Locale {
  const choisie = cookies().get(LOCALE_COOKIE)?.value;
  if (choisie === "fr" || choisie === "en") return choisie;
  const langue = (headers().get("accept-language") ?? "").trim().toLowerCase();
  return langue.startsWith("en") ? "en" : "fr";
}

export function getI18n() {
  const locale = getLocale();
  return {
    locale,
    t: (cle: Cle, vars?: Record<string, string | number>) => traduire(locale, cle, vars),
    prix: (montantEur: number) => formatPrix(montantEur, locale),
  };
}
