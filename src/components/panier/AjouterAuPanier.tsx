"use client";

import { useState } from "react";
import Link from "next/link";
import { usePanier } from "@/lib/panier";
import { Button } from "@/components/ui/Button";

export function AjouterAuPanier({ articleId, slug, nom, prix, image }: { articleId: string; slug: string; nom: string; prix: number; image: string | null }) {
  const { ajouter } = usePanier();
  const [ajoute, setAjoute] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      <Button
        variant="teal"
        onClick={() => {
          ajouter({ articleId, slug, nom, prix, image });
          setAjoute(true);
        }}
      >
        Ajouter au panier
      </Button>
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
