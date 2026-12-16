"use client";

import { useRouter } from "next/navigation";
import { LOCALE_COOKIE, type Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";

export function LangSwitch() {
  const router = useRouter();
  const { locale, t } = useI18n();

  function choisir(l: Locale) {
    if (l === locale) return;
    document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }

  return (
    <div role="group" aria-label={t("langue.label")} className="flex h-11 items-center border border-base-600 text-sm font-bold uppercase">
      {(["fr", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => choisir(l)}
          aria-pressed={locale === l}
          className={`h-full px-3 ${locale === l ? "bg-accent-pink text-base-950" : "text-ink-muted hover:text-accent-pink"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
