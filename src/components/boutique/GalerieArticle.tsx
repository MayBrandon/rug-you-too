"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n/client";

export function GalerieArticle({ images, nom }: { images: string[]; nom: string }) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const [debutTouche, setDebutTouche] = useState<number | null>(null);

  if (images.length === 0) {
    return (
      <div className="flex aspect-square w-full items-center justify-center bg-base-700 text-ink-faint">
        {t("galerie.aVenir")}
      </div>
    );
  }

  const total = images.length;
  const aller = (i: number) => setIndex((i + total) % total);

  return (
    <div className="flex flex-col gap-3">
      <div
        className="relative aspect-square w-full overflow-hidden bg-base-800"
        onTouchStart={(e) => setDebutTouche(e.touches[0]?.clientX ?? null)}
        onTouchEnd={(e) => {
          if (debutTouche === null || total < 2) return;
          const fin = e.changedTouches[0]?.clientX;
          if (fin === undefined) return;
          const diff = fin - debutTouche;
          if (Math.abs(diff) > 40) aller(diff < 0 ? index + 1 : index - 1);
          setDebutTouche(null);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={images[index]} alt={`${nom} – ${t("galerie.photo", { n: index + 1 })}`} className="h-full w-full object-contain" />
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={() => aller(index - 1)}
              aria-label={t("galerie.precedente")}
              className="absolute left-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center bg-base-950/70 text-xl text-ink-light"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => aller(index + 1)}
              aria-label={t("galerie.suivante")}
              className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center bg-base-950/70 text-xl text-ink-light"
            >
              ›
            </button>
            <span className="absolute bottom-2 right-2 bg-base-950/70 px-2 py-1 text-xs font-bold text-ink-light">
              {index + 1} / {total}
            </span>
          </>
        )}
      </div>
      {total > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {images.map((url, i) => (
            <button
              key={url}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={t("galerie.voir", { n: i + 1 })}
              className={`h-16 w-16 shrink-0 overflow-hidden border-2 ${i === index ? "border-accent-pink" : "border-base-600"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
