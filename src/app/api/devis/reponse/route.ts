import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { reponseDevisSchema } from "@/lib/validations/devis";

/**
 * POST /api/devis/reponse
 * Le client accepte ou refuse le devis reçu. L'acceptation passe par la
 * fonction SQL accepter_devis (voir supabase/migrations/0006) qui vérifie que
 * la demande appartient bien au client puis crée la commande.
 */
export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const parsed = reponseDevisSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { demandeId, reponse } = parsed.data;

  if (reponse === "accepte") {
    const { data: commandeId, error } = await supabase.rpc("accepter_devis", { p_demande: demandeId });
    if (error) return NextResponse.json({ error: error.message }, { status: 409 });
    return NextResponse.json({ ok: true, commandeId });
  }

  const { error } = await supabase
    .from("demandes_devis")
    .update({ statut: "refuse" })
    .eq("id", demandeId)
    .eq("client_id", user.id)
    .eq("statut", "devis_envoye");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
