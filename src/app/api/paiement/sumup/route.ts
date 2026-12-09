import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { creerCheckout, sumupConfigure } from "@/lib/sumup";

const schema = z.object({ commandeId: z.string().uuid() });

/**
 * POST /api/paiement/sumup
 * Crée le paiement SumUp d'une commande du client connecté (montant relu en
 * base) et renvoie l'adresse de la page de paiement SumUp.
 */
export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Commande invalide" }, { status: 400 });

  if (!sumupConfigure() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      { error: "Le paiement en ligne n'est pas encore activé. Ta commande est bien enregistrée, tu seras contacté pour le règlement." },
      { status: 503 }
    );
  }

  const { data: commande } = await supabase
    .from("commandes")
    .select("id, prix_final, statut, client_id")
    .eq("id", parsed.data.commandeId)
    .eq("client_id", user.id)
    .single();

  if (!commande) return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  if (commande.statut !== "en_attente_paiement") {
    return NextResponse.json({ error: "Cette commande est déjà réglée ou annulée." }, { status: 409 });
  }

  const origine = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;

  try {
    const checkout = await creerCheckout({
      reference: `${commande.id}-${Date.now()}`,
      montant: Number(commande.prix_final),
      description: `Commande Rug You Too ${commande.id.slice(0, 8)}`,
      redirectUrl: `${origine}/paiement/retour?commande=${commande.id}`,
    });

    const admin = createAdminClient();
    await admin
      .from("commandes")
      .update({ sumup_checkout_id: checkout.id, sumup_checkout_url: checkout.url })
      .eq("id", commande.id);

    return NextResponse.json({ url: checkout.url });
  } catch {
    return NextResponse.json({ error: "Le paiement n'a pas pu démarrer, réessaie dans un instant." }, { status: 502 });
  }
}
