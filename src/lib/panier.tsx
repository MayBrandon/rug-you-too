"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type LignePanier = {
  articleId: string;
  slug: string;
  nom: string;
  prix: number;
  image: string | null;
  quantite: number;
  stockMax: number | null;
  personnalisation: string;
};

type PanierContexte = {
  lignes: LignePanier[];
  total: number;
  nombre: number;
  pret: boolean;
  ajouter: (ligne: Omit<LignePanier, "quantite">) => void;
  changerPersonnalisation: (articleId: string, texte: string) => void;
  changerQuantite: (articleId: string, quantite: number) => void;
  retirer: (articleId: string) => void;
  vider: () => void;
};

const CLE = "rug-you-too-panier";
const Ctx = createContext<PanierContexte | null>(null);

export function PanierProvider({ children }: { children: React.ReactNode }) {
  const [lignes, setLignes] = useState<LignePanier[]>([]);
  const [pret, setPret] = useState(false);

  useEffect(() => {
    try {
      const brut = window.localStorage.getItem(CLE);
      if (brut) {
        const lues = JSON.parse(brut) as Partial<LignePanier>[];
        setLignes(lues.map((x) => ({ stockMax: null, personnalisation: "", ...x }) as LignePanier));
      }
    } catch {
      // panier illisible : on repart de zéro
    }
    setPret(true);
  }, []);

  useEffect(() => {
    if (!pret) return;
    try {
      window.localStorage.setItem(CLE, JSON.stringify(lignes));
    } catch {
      // stockage indisponible : le panier reste en mémoire
    }
  }, [lignes, pret]);

  const ajouter = useCallback((ligne: Omit<LignePanier, "quantite">) => {
    setLignes((l) => {
      const existante = l.find((x) => x.articleId === ligne.articleId);
      if (existante) {
        return l.map((x) =>
          x.articleId === ligne.articleId
            ? { ...x, stockMax: ligne.stockMax, personnalisation: ligne.personnalisation || x.personnalisation, quantite: Math.min(ligne.stockMax ?? 20, 20, x.quantite + 1) }
            : x
        );
      }
      return [...l, { ...ligne, quantite: 1 }];
    });
  }, []);

  const changerPersonnalisation = useCallback((articleId: string, texte: string) => {
    setLignes((l) => l.map((x) => (x.articleId === articleId ? { ...x, personnalisation: texte } : x)));
  }, []);

  const changerQuantite = useCallback((articleId: string, quantite: number) => {
    setLignes((l) =>
      quantite <= 0
        ? l.filter((x) => x.articleId !== articleId)
        : l.map((x) => (x.articleId === articleId ? { ...x, quantite: Math.min(x.stockMax ?? 20, 20, quantite) } : x))
    );
  }, []);

  const retirer = useCallback((articleId: string) => setLignes((l) => l.filter((x) => x.articleId !== articleId)), []);
  const vider = useCallback(() => setLignes([]), []);

  const valeur = useMemo<PanierContexte>(
    () => ({
      lignes,
      total: Math.round(lignes.reduce((s, x) => s + x.prix * x.quantite, 0) * 100) / 100,
      nombre: lignes.reduce((s, x) => s + x.quantite, 0),
      pret,
      ajouter,
      changerPersonnalisation,
      changerQuantite,
      retirer,
      vider,
    }),
    [lignes, pret, ajouter, changerPersonnalisation, changerQuantite, retirer, vider]
  );

  return <Ctx.Provider value={valeur}>{children}</Ctx.Provider>;
}

export function usePanier(): PanierContexte {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("usePanier doit être utilisé dans <PanierProvider>");
  return ctx;
}
