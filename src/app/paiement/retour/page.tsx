import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { lireCheckout, sumupConfigure } from "@/lib/sumup";
import { Button } from "@/components/ui/Button";

export const dynamic = "force-dynamic";

/**
 * Page où SumUp renvoie le client après le paiement. On ne croit pas l'adresse :
 * on redemande à SumUp l'état réel du paiement avant de passer la commande en "payée".
 */
export default async function RetourPaiementPage({ searchParams }: { searchParams: { commande?: string } }) {
  const supabase = createClient();
  const id = searchParams.commande;
  if (!id) redirect("/boutique");

  const { data: brut } = await supabase.rpc("lire_commande", { p_id: id });
  const commande = brut as { id: string; prix_final: number; statut: string; sumup_checkout_id: string | null } | null;
  if (!commande) redirect("/boutique");

  let paye = commande.statut !== "en_attente_paiement" && commande.statut !== "annulee";

  if (!paye && commande.sumup_checkout_id && sumupConfigure() && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const checkout = await lireCheckout(commande.sumup_checkout_id);
    if (checkout?.status === "PAID" && Number(checkout.amount) === Number(commande.prix_final)) {
      const admin = createAdminClient();
      await admin.from("commandes").update({ statut: "payee", payee_le: new Date().toISOString() }).eq("id", commande.id);
      paye = true;
    }
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6 px-5 py-16 text-center sm:px-8">
      {paye ? (
        <>
          <h1 className="font-display text-4xl">Merci !</h1>
          <p className="text-ink-muted">Ton paiement est bien reçu. Ta commande passe en préparation, je te tiens informé de la suite.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button href={`/facture/${commande.id}`} variant="pink">
              Voir ma facture
            </Button>
            <Button href="/boutique" variant="teal">
              Retour à la boutique
            </Button>
          </div>
        </>
      ) : (
        <>
          <h1 className="font-display text-4xl">Paiement non confirmé</h1>
          <p className="text-ink-muted">Nous n&apos;avons pas reçu la confirmation de ton paiement. Aucun montant n&apos;est pris tant qu&apos;il n&apos;est pas validé. Tu peux réessayer.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button href={`/paiement/${commande.id}`} variant="pink">
              Réessayer
            </Button>
            <Link href="/contact" className="self-center text-sm text-accent-teal hover:underline">
              Un souci ? Écris-moi
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
