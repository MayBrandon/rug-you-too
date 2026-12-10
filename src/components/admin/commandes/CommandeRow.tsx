"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BoutonSupprimer } from "@/components/admin/BoutonSupprimer";
import { STATUTS_COMMANDE_LABELS } from "@/lib/constants";
import type { StatutCommande, CategorieTapis } from "@/types/database.types";

export interface CommandeRowData {
  id: string;
  demandeDevisId: string | null;
  articleNom: string | null;
  adresse: string | null;
  categorie: CategorieTapis | null;
  clientNom: string | null;
  clientTelephone: string | null;
  clientEmail: string | null;
  prixFinal: number;
  statut: StatutCommande;
  numeroSuivi: string | null;
  transporteur: string | null;
  createdAt: string;
}

/** Ouvre ta messagerie avec le mail de remerciement et le lien de la facture déjà écrits. */
function lienMailFacture(c: CommandeRowData): string {
  const prenom = (c.clientNom ?? "").split(" ")[0] || "";
  const lien = `${window.location.origin}/facture/${c.id}`;
  const sujet = "Ta commande Rug You Too — merci et voici ta facture";
  const corps = `Bonjour${prenom ? ` ${prenom}` : ""},

Un grand merci d'avoir commandé chez Rug You Too, ça me fait vraiment plaisir !

Ton paiement est bien reçu. Tu peux consulter, imprimer ou enregistrer ta facture en PDF ici :
${lien}

Je te tiens informé de l'avancement de ta commande (fabrication, expédition). Si tu as la moindre question, réponds simplement à ce mail.

Merci encore pour ta confiance,
Brandon
Rug You Too — Atelier Brillance`;
  return `mailto:${c.clientEmail}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}`;
}

const STATUTS: StatutCommande[] = [
  "en_attente_paiement",
  "payee",
  "en_production",
  "expediee",
  "livree",
  "annulee",
];

export function CommandeRow({ commande }: { commande: CommandeRowData }) {
  const router = useRouter();
  const [statut, setStatut] = useState<StatutCommande>(commande.statut);
  const [numeroSuivi, setNumeroSuivi] = useState(commande.numeroSuivi ?? "");
  const [transporteur, setTransporteur] = useState(commande.transporteur ?? "");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const modifie =
    statut !== commande.statut ||
    numeroSuivi !== (commande.numeroSuivi ?? "") ||
    transporteur !== (commande.transporteur ?? "");

  async function enregistrer() {
    setEnvoi(true);
    setErreur(null);
    try {
      const res = await fetch(`/api/admin/commandes/${commande.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ statut, numeroSuivi, transporteur }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setErreur(body?.error?._errors?.[0] ?? body?.error ?? "Erreur lors de l'enregistrement.");
        return;
      }
      router.refresh();
    } catch (err) {
      setErreur(err instanceof Error ? err.message : "Erreur inattendue.");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 border border-base-600 bg-base-800 p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-semibold uppercase">
            {commande.articleNom ?? `Tapis ${commande.categorie ?? "—"}`}
            {["payee", "en_production", "expediee", "livree"].includes(statut) && (
              <>
                <a
                  href={`/facture/${commande.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="ml-2 text-xs font-bold normal-case text-accent-gold hover:underline"
                >
                  Facture
                </a>
                {commande.clientEmail && (
                  <a href={lienMailFacture(commande)} className="ml-2 text-xs font-bold normal-case text-accent-teal hover:underline">
                    Envoyer la facture par mail
                  </a>
                )}
              </>
            )}
            {commande.demandeDevisId && (
              <Link
                href={`/admin/devis/${commande.demandeDevisId}`}
                className="ml-2 text-xs font-normal normal-case text-accent-teal hover:underline"
              >
                voir la demande
              </Link>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-muted">
            <span>{commande.clientNom ?? "Client sans nom"}</span>
            {commande.clientTelephone && (
              <a href={`tel:${commande.clientTelephone.replace(/\s/g, "")}`} className="font-semibold text-accent-teal underline-offset-2 hover:underline">
                {commande.clientTelephone}
              </a>
            )}
            {commande.clientEmail && (
              <a
                href={
                  ["payee", "en_production", "expediee", "livree"].includes(statut)
                    ? `mailto:${commande.clientEmail}?subject=${encodeURIComponent("Ta facture Rug You Too")}&body=${encodeURIComponent(
                        `Bonjour${commande.clientNom ? " " + commande.clientNom : ""},\n\nMerci pour ta commande ! Tu peux voir et télécharger ta facture ici :\n${typeof window !== "undefined" ? window.location.origin : ""}/facture/${commande.id}\n\nÀ bientôt,\nBrandon — Rug You Too`
                      )}`
                    : `mailto:${commande.clientEmail}`
                } className="font-semibold text-accent-teal underline-offset-2 hover:underline">
                {commande.clientEmail}
              </a>
            )}
            <span className="text-ink-faint">·</span>
            {new Date(commande.createdAt).toLocaleDateString("fr-FR", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </div>
        </div>
        <span className="font-display text-xl text-accent-gold">{commande.prixFinal} €</span>
      </div>
      {commande.adresse && <p className="text-xs text-ink-muted">Livraison : {commande.adresse}</p>}

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs text-ink-faint">
          Statut
          <select
            value={statut}
            onChange={(e) => setStatut(e.target.value as StatutCommande)}
            className="border border-base-600 bg-base-950 p-2 text-base focus:border-accent-pink focus:outline-none"
          >
            {STATUTS.map((s) => (
              <option key={s} value={s}>
                {STATUTS_COMMANDE_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-ink-faint">
          Transporteur
          <input
            value={transporteur}
            onChange={(e) => setTransporteur(e.target.value)}
            placeholder="Ex : Colissimo"
            className="w-40 border border-base-600 bg-base-950 p-2 text-base focus:border-accent-pink focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-ink-faint">
          N° de suivi
          <input
            value={numeroSuivi}
            onChange={(e) => setNumeroSuivi(e.target.value)}
            className="w-48 border border-base-600 bg-base-950 p-2 text-base focus:border-accent-pink focus:outline-none"
          />
        </label>

        {modifie && (
          <button
            type="button"
            onClick={enregistrer}
            disabled={envoi}
            className="bg-accent-teal px-3 py-2 text-xs font-bold uppercase text-base-950"
          >
            {envoi ? "…" : "Enregistrer"}
          </button>
        )}
      </div>
      {erreur && <p className="text-xs text-accent-pink">{erreur}</p>}
      <BoutonSupprimer url={`/api/admin/commandes/${commande.id}`} question="Supprimer cette commande ?" />
    </div>
  );
}
