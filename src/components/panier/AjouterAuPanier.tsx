"use client";

import { useState } from "react";
import Link from "next/link";
import { usePanier } from "@/lib/panier";
import { Button } from "@/components/ui/Button";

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
  const [ajoute, setAjoute] = useState(false);
  const [perso, setPerso] = useState("");

  return (
    <div className="flex flex-col gap-4">
      {personnalisable && (
        <label className="flex flex-col gap-1 text-sm">
          Ta personnalisation (texte, couleurs, idée…)
          <textarea
            value={perso}
            onChange={(e) => setPerso(e.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="Ex : prénom « Léo » en blanc sur fond bleu"
            className="border border-base-600 bg-base-800 p-3 text-base text-ink-light focus:border-accent-pink focus:outline-none"
          />
          <span className="text-xs text-ink-faint">
            Pour envoyer un logo ou une image, passe par la page{" "}
            <Link href="/contact" className="text-accent-teal underline">
              contact
            </Link>
            .
          </span>
        </label>
      )}
      {stock !== null && stock > 0 && stock <= 5 && <p className="text-sm text-accent-gold">Plus que {stock} en stock</p>}
      <div>
        <Button
          variant="teal"
          onClick={() => {
            ajouter({ articleId, slug, nom, prix, image, stockMax: stock, personnalisation: perso.trim() });
            setAjoute(true);
          }}
        >
          Ajouter au panier
        </Button>
      </div>
      {ajoute && (
        <p className="text-sm text-accent-teal">
          Ajouté au panier.{" "}
          <Link href="/panier" className="underline">
            Voir mon panier
          </Link>
        </p>
      )}
    </div>
  );
}
