import { createClient } from "@/lib/supabase/server";
import { CommandeRow } from "@/components/admin/commandes/CommandeRow";
import type { CategorieTapis } from "@/types/database.types";

export const dynamic = "force-dynamic";

export default async function AdminCommandesPage() {
  const supabase = createClient();

  const { data: commandes } = await supabase
    .from("commandes")
    .select("*")
    .order("created_at", { ascending: false });

  const clientIds = [...new Set((commandes ?? []).map((c) => c.client_id).filter((id): id is string => id !== null))];
  const demandeIds = [...new Set((commandes ?? []).map((c) => c.demande_devis_id).filter((id): id is string => id !== null))];

  let profiles: { id: string; nom_complet: string | null; telephone: string | null }[] = [];
  if (clientIds.length > 0) {
    const { data } = await supabase.from("profiles").select("id, nom_complet, telephone").in("id", clientIds);
    profiles = data ?? [];
  }

  let demandes: { id: string; categorie: CategorieTapis }[] = [];
  if (demandeIds.length > 0) {
    const { data } = await supabase.from("demandes_devis").select("id, categorie").in("id", demandeIds);
    demandes = data ?? [];
  }

  const articleIds = [...new Set((commandes ?? []).map((c) => c.article_id).filter((id): id is string => id !== null))];
  let articles: { id: string; nom: string }[] = [];
  if (articleIds.length > 0) {
    const { data } = await supabase.from("articles").select("id, nom").in("id", articleIds);
    articles = data ?? [];
  }
  const articleById = new Map(articles.map((a) => [a.id, a.nom]));

  const profilById = new Map(profiles.map((p) => [p.id, p]));
  const categorieByDemandeId = new Map(demandes.map((d) => [d.id, d.categorie]));

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl">Commandes</h1>

      <div className="flex flex-col gap-3">
        {(commandes ?? []).map((commande) => (
          <CommandeRow
            key={commande.id}
            commande={{
              id: commande.id,
              demandeDevisId: commande.demande_devis_id,
              articleNom: (commande.lignes ?? []).length > 0 ? commande.lignes.map((l) => `${l.quantite} × ${l.nom}${l.personnalisation ? ` (perso : ${l.personnalisation})` : ""}`).join(", ") : commande.article_id ? (articleById.get(commande.article_id) ?? "Article") : null,
              adresse: commande.adresse_livraison,
              categorie: commande.demande_devis_id ? (categorieByDemandeId.get(commande.demande_devis_id) ?? null) : null,
              clientNom: [commande.client_prenom, commande.client_nom].filter(Boolean).join(" ") || ((commande.client_id ? profilById.get(commande.client_id) : undefined)?.nom_complet ?? null),
              clientTelephone: commande.client_telephone ?? (commande.client_id ? profilById.get(commande.client_id) : undefined)?.telephone ?? null,
              clientEmail: commande.client_email,
              prixFinal: commande.prix_final,
              statut: commande.statut,
              numeroSuivi: commande.numero_suivi,
              transporteur: commande.transporteur,
              createdAt: commande.created_at,
            }}
          />
        ))}
        {!commandes?.length && <p className="text-ink-faint">Aucune commande pour le moment.</p>}
      </div>
    </div>
  );
}
