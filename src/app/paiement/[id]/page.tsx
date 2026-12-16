import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PayerButton } from "@/components/panier/PayerButton";
import { getI18n } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Paiement — Rug You Too" };

export default async function PaiementPage({ params }: { params: { id: string } }) {
  const { t, locale, prix } = getI18n();
  const supabase = createClient();
  const { data: brut } = await supabase.rpc("lire_commande", { p_id: params.id });
  const commande = brut as {
    id: string;
    prix_final: number;
    statut: string;
    lignes: { article_id: string; nom: string; prix: number; quantite: number; personnalisation?: string | null }[] | null;
    adresse_livraison: string | null;
    frais_livraison: number | null;
  } | null;
  if (!commande) notFound();

  const lignes = commande.lignes ?? [];

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8 px-5 py-10 sm:px-8 sm:py-16">
      <h1 className="font-display text-4xl">{t("pay.titre")}</h1>

      <div className="flex flex-col gap-3 border border-base-600 bg-base-800 p-5">
        {lignes.length > 0 ? (
          <ul className="flex flex-col gap-2 text-sm">
            {lignes.map((l) => (
              <li key={l.article_id} className="flex justify-between gap-4">
                <span>
                  {l.quantite} × {l.nom}
                  {l.personnalisation ? <span className="block text-xs text-ink-faint">{t("pay.perso", { texte: l.personnalisation })}</span> : null}
                </span>
                <span>{Math.round(l.prix * l.quantite * 100) / 100} €</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-muted">{t("pay.surMesure")}</p>
        )}
        {Number(commande.frais_livraison ?? 0) > 0 && (
          <div className="flex justify-between text-sm">
            <span>{t("pay.livraison")}</span>
            <span>{commande.frais_livraison} €</span>
          </div>
        )}
        {commande.adresse_livraison && <p className="whitespace-pre-line border-t border-base-600 pt-3 text-sm text-ink-muted">{t("pay.livraisonAdresse", { adresse: commande.adresse_livraison })}</p>}
        <div className="flex items-baseline justify-between border-t border-base-600 pt-3">
          <span className="uppercase text-ink-faint">{t("pay.total")}</span>
          <span className="font-display text-3xl text-accent-gold">{commande.prix_final} €</span>
        </div>
        {locale === "en" && (
          <p className="text-xs text-ink-faint">
            {t("devise.note")} (≈ {prix(commande.prix_final)})
          </p>
        )}
      </div>

      {commande.statut === "en_attente_paiement" ? (
        <PayerButton commandeId={commande.id} />
      ) : (
        <p className="text-accent-teal">{t("pay.regle")}</p>
      )}

      <Link href="/boutique" className="text-sm text-accent-teal hover:underline">
        {t("pay.retour")}
      </Link>
    </div>
  );
}
