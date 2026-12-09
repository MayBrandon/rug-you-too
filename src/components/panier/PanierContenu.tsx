"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePanier } from "@/lib/panier";
import { useUser } from "@/hooks/useUser";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";

const CHAMP = "border border-base-600 bg-base-800 p-3 text-base text-ink-light focus:border-accent-pink focus:outline-none";

export function PanierContenu() {
  const router = useRouter();
  const { lignes, total, pret, changerQuantite, changerPersonnalisation, retirer, vider } = usePanier();
  const { user, loading } = useUser();
  const [adresse, setAdresse] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  if (!pret) return <p className="text-ink-faint">Chargement…</p>;

  if (lignes.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-ink-muted">Ton panier est vide.</p>
        <div>
          <Button href="/boutique" variant="teal">
            Voir la boutique
          </Button>
        </div>
      </div>
    );
  }

  async function commander() {
    setErreur(null);
    setEnvoi(true);
    const supabase = createClient();
    const { data, error } = await supabase.rpc("creer_commande_panier", {
      p_items: lignes.map((l) => ({ article_id: l.articleId, quantite: l.quantite, personnalisation: l.personnalisation })),
      p_adresse: adresse,
    });
    setEnvoi(false);
    if (error || !data) {
      setErreur(error?.message ?? "Impossible de créer la commande.");
      return;
    }
    vider();
    router.push(`/paiement/${data}`);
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
              <div className="text-sm text-ink-faint">{l.prix} € l&apos;unité</div>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" aria-label="Moins" onClick={() => changerQuantite(l.articleId, l.quantite - 1)} className="h-11 w-11 border border-base-600 text-lg hover:border-accent-pink">
                −
              </button>
              <span className="w-8 text-center">{l.quantite}</span>
              <button type="button" aria-label="Plus" onClick={() => changerQuantite(l.articleId, l.quantite + 1)} className="h-11 w-11 border border-base-600 text-lg hover:border-accent-pink">
                +
              </button>
            </div>
            <span className="w-24 text-right font-display text-xl text-accent-gold">{Math.round(l.prix * l.quantite * 100) / 100} €</span>
            <button type="button" onClick={() => retirer(l.articleId)} className="text-xs uppercase text-accent-pink hover:underline">
              Retirer
            </button>
            {l.personnalisation !== "" && (
              <label className="flex w-full flex-col gap-1 text-xs text-ink-faint">
                Personnalisation
                <textarea
                  value={l.personnalisation}
                  onChange={(e) => changerPersonnalisation(l.articleId, e.target.value)}
                  rows={2}
                  maxLength={1000}
                  className="border border-base-600 bg-base-900 p-2 text-base text-ink-light focus:border-accent-pink focus:outline-none"
                />
              </label>
            )}
            {l.stockMax !== null && l.quantite >= l.stockMax && <p className="w-full text-xs text-accent-gold">Quantité maximum en stock atteinte.</p>}
          </li>
        ))}
      </ul>

      <div className="flex items-baseline justify-between border-t border-base-600 pt-4">
        <span className="uppercase text-ink-faint">Total</span>
        <span className="font-display text-3xl text-accent-gold">{total} €</span>
      </div>

      {!loading && !user ? (
        <div className="flex flex-col gap-3 border border-base-600 bg-base-800 p-5">
          <p className="text-ink-muted">Connecte-toi pour finaliser ta commande. Ton panier est conservé.</p>
          <div className="flex flex-wrap gap-3">
            <Button href="/auth/connexion?next=/panier" variant="teal">
              Se connecter
            </Button>
            <Button href="/auth/inscription?next=/panier" variant="outline">
              Créer un compte
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm">
            Adresse de livraison
            <textarea value={adresse} onChange={(e) => setAdresse(e.target.value)} rows={3} className={CHAMP} placeholder="Nom, rue, code postal, ville" autoComplete="street-address" />
          </label>
          {erreur && <p className="text-sm text-accent-pink">{erreur}</p>}
          <div>
            <Button variant="pink" onClick={commander} disabled={envoi || !adresse.trim() || !user}>
              {envoi ? "…" : "Passer au paiement"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
