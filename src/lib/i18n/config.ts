export type Locale = "fr" | "en";

export const LOCALE_COOKIE = "ryt_locale";

/**
 * Taux indicatif EUR → GBP pour l'affichage en livres (1 € = 0,84 £).
 * Modifiable sans toucher au code : variable Netlify NEXT_PUBLIC_TAUX_EUR_GBP.
 * Le paiement reste toujours débité en euros.
 */
export const TAUX_EUR_GBP = Number(process.env.NEXT_PUBLIC_TAUX_EUR_GBP) || 0.84;

export function formatPrix(montantEur: number, locale: Locale): string {
  if (locale === "en") {
    return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(montantEur * TAUX_EUR_GBP);
  }
  return `${Math.round(montantEur * 100) / 100} €`;
}

export function textePour(locale: Locale, fr: string, en: string | null | undefined): string {
  return locale === "en" && en && en.trim() !== "" ? en : fr;
}

export function formatEuros(montantEur: number): string {
  return `${Math.round(montantEur * 100) / 100} €`;
}
