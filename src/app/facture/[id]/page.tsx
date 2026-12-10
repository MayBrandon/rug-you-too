import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ENTREPRISE as E } from "@/lib/entreprise";
import { BoutonImprimer } from "@/components/legal/BoutonImprimer";

export const dynamic = "force-dynamic";
export const metadata = { title: "Facture — Rug You Too", robots: { index: false, follow: false } };

type Facture = {
  erreur?: string;
  numero: string;
  date: string;
  prix_final: number;
  lignes: { nom: string; prix: number; quantite: number; personnalisation?: string | null }[] | null;
  categorie: string | null;
  configuration: Record<string, string | string[]> | null;
  client_prenom: string | null;
  client_nom: string | null;
  client_email: string | null;
  client_telephone: string | null;
  adresse: string | null;
  frais_livraison: number | null;
};

const euro = (n: number) => `${(Math.round(n * 100) / 100).toFixed(2).replace(".", ",")} €`;

export default async function FacturePage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const { data } = await supabase.rpc("lire_facture", { p_id: params.id });
  const f = data as Facture | null;
  if (!f) notFound();

  if (f.erreur) {
    return (
      <div className="mx-auto max-w-xl px-5 py-16 text-center">
        <h1 className="font-display text-3xl">Facture indisponible</h1>
        <p className="mt-3 text-ink-muted">La facture est disponible dès que la commande est réglée.</p>
      </div>
    );
  }

  const lignes =
    f.lignes && f.lignes.length > 0
      ? f.lignes.map((l) => ({ libelle: l.nom + (l.personnalisation ? ` (personnalisation : ${l.personnalisation})` : ""), quantite: l.quantite, pu: l.prix }))
      : [
          {
            libelle:
              `Tapis tufté main sur mesure${f.categorie ? ` — ${f.categorie}` : ""}` +
              (f.configuration
                ? ` (${[f.configuration.taille, f.configuration.forme].filter((x) => typeof x === "string").join(", ")})`
                : ""),
            quantite: 1,
            pu: f.prix_final,
          },
        ];

  const frais = Number(f.frais_livraison ?? 0);
  if (frais > 0) lignes.push({ libelle: "Frais de livraison", quantite: 1, pu: frais });

  const date = new Date(f.date).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
  const nomClient = [f.client_prenom, f.client_nom].filter(Boolean).join(" ");

  return (
    <div className="facture fixed inset-0 z-[100] overflow-auto bg-neutral-200 print:static print:overflow-visible print:bg-white">
      <style>{`@media print { body * { visibility: hidden !important; } .facture, .facture * { visibility: visible !important; } .facture { position: absolute !important; left: 0; top: 0; width: 100%; background: #fff !important; } .no-print { display: none !important; } @page { margin: 14mm; } }`}</style>
      <div className="no-print mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-4">
        <a href="/" className="text-sm font-semibold text-black underline">
          ← Retour au site
        </a>
        <BoutonImprimer />
      </div>

      <div className="mx-auto mb-8 max-w-3xl bg-white p-8 text-[15px] leading-relaxed text-black shadow print:mb-0 print:max-w-none print:p-0 print:shadow-none sm:p-12">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="text-2xl font-bold">Rug You Too</p>
            <p>{E.adresse}</p>
            <p>{E.email}</p>
            <p>SIRET : {E.siret}</p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold uppercase">Facture</p>
            <p className="mt-1">N° {f.numero}</p>
            <p>Date : {date}</p>
          </div>
        </div>

        <div className="mt-10 border border-neutral-300 p-4">
          <p className="text-xs font-bold uppercase text-neutral-500">Facturé à</p>
          <p className="font-semibold">{nomClient || "Client"}</p>
          {f.adresse && <p className="whitespace-pre-line">{f.adresse}</p>}
          {f.client_email && <p>{f.client_email}</p>}
          {f.client_telephone && <p>{f.client_telephone}</p>}
        </div>

        <table className="mt-10 w-full border-collapse text-left">
          <thead>
            <tr className="border-b-2 border-black text-sm uppercase">
              <th className="py-2 pr-2">Désignation</th>
              <th className="py-2 text-right">Qté</th>
              <th className="py-2 text-right">Prix unitaire</th>
              <th className="py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((l, i) => (
              <tr key={i} className="border-b border-neutral-300 align-top">
                <td className="py-3 pr-2">{l.libelle}</td>
                <td className="py-3 text-right">{l.quantite}</td>
                <td className="py-3 text-right">{euro(l.pu)}</td>
                <td className="py-3 text-right">{euro(l.pu * l.quantite)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-6 flex justify-end">
          <div className="w-full max-w-xs">
            <div className="flex justify-between py-1">
              <span>Total HT</span>
              <span>{euro(f.prix_final)}</span>
            </div>
            <div className="flex justify-between py-1">
              <span>TVA</span>
              <span>0,00 €</span>
            </div>
            <div className="flex justify-between border-t-2 border-black py-2 text-lg font-bold">
              <span>Total à payer TTC</span>
              <span>{euro(f.prix_final)}</span>
            </div>
            <p className="text-right text-sm">Réglée par carte bancaire — facture acquittée.</p>
          </div>
        </div>

        <p className="mt-10 border-t border-neutral-300 pt-4 text-sm text-neutral-600">
          Rug You Too — {E.exploitant}, {E.statut.toLowerCase()}. {E.tva}. Pas d&apos;escompte pour paiement anticipé.
        </p>
      </div>
    </div>
  );
}
