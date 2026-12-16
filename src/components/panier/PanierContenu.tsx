"use client";

import Link from "next/link";
import { usePanier } from "@/lib/panier";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";

export function PanierContenu() {
  const { lignes, total, pret, changerQuantite, changerPersonnalisation, retirer } = usePanier();
  const { t, locale, prix } = useI18n();

  if (!pret) return <p className="text-ink-faint">{t("pc.chargement")}</p>;

  if (lignes.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-ink-muted">{t("pc.vide")}</p>
        <div>
          <Button href="/boutique" variant="teal">
            {t("pc.voirBoutique")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <ul className="flex flex-col gap-3">
        {lignes.map((l) => (
          <li key={l.articleId} className="flex flex-wrap items-center gap-4 border border-base-600 bg-base-800 p-4">
            {l.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={l.image} alt="" className="h-20 w-20 object-cover" />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center bg-base-700 text-xs text-ink-faint">Photo</div>
            )}
            <div className="min-w-[140px] flex-1">
              <Link href={`/boutique/${l.slug}`} className="font-semibold hover:text-accent-pink">
                {l.nom}
              </Link>
              <div className="text-sm text-ink-faint">{prix(l.prix)} {t("pc.unite")}</div>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" aria-label={t("pc.moins")} onClick={() => changerQuantite(l.articleId, l.quantite - 1)} className="h-11 w-11 border border-base-600 text-lg hover:border-accent-pink">
                −
              </button>
              <span className="w-8 text-center">{l.quantite}</span>
              <button type="button" aria-label={t("pc.plus")} onClick={() => changerQuantite(l.articleId, l.quantite + 1)} className="h-11 w-11 border border-base-600 text-lg hover:border-accent-pink">
                +
              </button>
            </div>
            <span className="w-24 text-right font-display text-xl text-accent-gold">{prix(l.prix * l.quantite)}</span>
            <button type="button" onClick={() => retirer(l.articleId)} className="text-xs uppercase text-accent-pink hover:underline">
              {t("pc.retirer")}
            </button>
            {l.personnalisation !== "" && (
              <label className="flex w-full flex-col gap-1 text-xs text-ink-faint">
                {t("pc.perso")}
                <textarea
                  value={l.personnalisation}
                  onChange={(e) => changerPersonnalisation(l.articleId, e.target.value)}
                  rows={2}
                  maxLength={1000}
                  className="border border-base-600 bg-base-900 p-2 text-base text-ink-light focus:border-accent-pink focus:outline-none"
                />
              </label>
            )}
            {l.stockMax !== null && l.quantite >= l.stockMax && <p className="w-full text-xs text-accent-gold">{t("pc.stockMax")}</p>}
          </li>
        ))}
      </ul>

      <div className="flex items-baseline justify-between border-t border-base-600 pt-4">
        <span className="uppercase text-ink-faint">{t("pc.total")}</span>
        <span className="font-display text-3xl text-accent-gold">{prix(total)}</span>
      </div>
      {locale === "en" && <p className="-mt-4 text-xs text-ink-faint">{t("devise.note")}</p>}

      <div>
        <Button href="/commande" variant="pink">
          {t("pc.commander")}
        </Button>
      </div>
    </div>
  );
}
