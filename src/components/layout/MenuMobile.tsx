"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";

export function MenuMobile({ liens }: { liens: { href: string; label: string }[] }) {
  const { t } = useI18n();
  const [ouvert, setOuvert] = useState(false);
  const racine = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // Ferme le menu quand on change de page.
  useEffect(() => setOuvert(false), [pathname]);

  // Ferme le menu quand on touche/clique en dehors, ou avec Échap.
  useEffect(() => {
    if (!ouvert) return;
    const dehors = (e: Event) => {
      if (racine.current && !racine.current.contains(e.target as Node)) setOuvert(false);
    };
    const echap = (e: KeyboardEvent) => e.key === "Escape" && setOuvert(false);
    document.addEventListener("pointerdown", dehors);
    document.addEventListener("keydown", echap);
    return () => {
      document.removeEventListener("pointerdown", dehors);
      document.removeEventListener("keydown", echap);
    };
  }, [ouvert]);

  return (
    <div ref={racine}>
      <button
        type="button"
        onClick={() => setOuvert((o) => !o)}
        aria-expanded={ouvert}
        aria-label={ouvert ? t("menu.fermer") : t("menu.ouvrir")}
        className="flex h-11 w-11 items-center justify-center border border-base-600 text-ink-light"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          {ouvert ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      {ouvert && (
        <nav className="absolute left-0 right-0 top-full z-50 flex flex-col gap-1 border-b-[3px] border-accent-pink bg-base-800 px-5 py-4 shadow-lg">
          {liens.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOuvert(false)} className="px-2 py-3 text-lg font-semibold uppercase tracking-wide text-ink-muted hover:text-accent-pink">
              {l.label}
            </Link>
          ))}
          <div className="pt-3">
            <Button href="/devis" variant="teal" className="w-full">
              {t("nav.devis")}
            </Button>
          </div>
        </nav>
      )}
    </div>
  );
}
