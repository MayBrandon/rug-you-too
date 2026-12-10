import { createClient } from "@/lib/supabase/server";
import { LivraisonForm } from "@/components/admin/livraison/LivraisonForm";

export const dynamic = "force-dynamic";

export default async function AdminLivraisonPage() {
  const supabase = createClient();
  const [{ data: tarifs }, { data: reglage }] = await Promise.all([
    supabase.from("tarifs_livraison").select("poids_max_g, prix").order("poids_max_g"),
    supabase.from("reglages").select("valeur").eq("cle", "livraison_offerte_des").maybeSingle(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl">Livraison</h1>
      <p className="max-w-2xl text-ink-muted">
        La livraison est offerte à partir du montant que tu choisis. En dessous, les frais dépendent du poids de la commande
        (poids de chaque article à renseigner dans Boutique). Tant que la grille est vide, la livraison est gratuite.
      </p>
      <LivraisonForm
        offerteDes={reglage?.valeur ?? ""}
        tarifs={(tarifs ?? []).map((t) => ({ poidsMaxG: t.poids_max_g, prix: Number(t.prix) }))}
      />
    </div>
  );
}
