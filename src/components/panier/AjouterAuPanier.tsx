"use client";

import { useState } from "react";
import Link from "next/link";
import { usePanier } from "@/lib/panier";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";

type Props = {
  articleId: string;
  slug: string;
  nom: string;
  prix: number;
  image: string | null;
  personnalisable: boolean;
  stock: number | null;
};

export function AjouterAuPanier({ articleId, slug, nom, prix, image, personnalisable, stock }: Props) {
  const { ajouter } = usePanier();
  const { t } = useI18n();
  const [ajoute, setAjoute] = useState(false);
  const [perso, setPerso] = useState("");

  return (
    <div className="flex flex-col gap-4">
      {personnalisable && (
        <label className="flex flex-col gap-1 text-sm">
          {t("ajout.perso")}
          <textarea
            value={perso}
            onChange={(e) => setPerso(e.target.value)}
            rows={3}
            maxLength={1000}
            placeholder={t("ajout.persoExemple")}
            className="border border-base-600 bg-base-800 p-3 text-base text-ink-light focus:border-accent-pink focus:outline-none"
          />
          <span className="text-xs text-ink-faint">
            {t("ajout.logo1")}{" "}
            <Link href="/contact" className="text-accent-teal underline">
              {t("ajout.logo2")}
            </Link>
            .
          </span>
        </label>
      )}
      {stock !== null && stock > 0 && stock <= 5 && <p className="text-sm text-accent-gold">{t("ajout.stock", { n: stock })}</p>}
      <div>
        <Button
          variant="teal"
          onClick={() => {
            ajouter({ articleId, slug, nom, prix, image, stockMax: stock, personnalisation: perso.trim() });
            setAjoute(true);
          }}
        >
          {t("ajout.bouton")}
        </Button>
      </div>
      {ajoute && (
        <p className="text-sm text-accent-teal">
          {t("ajout.ajoute")}{" "}
          <Link href="/panier" className="underline">
            {t("ajout.voir")}
          </Link>
        </p>
      )}
    </div>
  );
}
