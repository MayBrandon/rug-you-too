import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { reponseDevisSchema } from "@/lib/validations/devis";

/**
 * POST /api/devis/reponse
 * Le client (sans compte, avec son lien secret) accepte ou refuse son devis.
 * L'acceptation crée la commande via la fonction SQL accepter_devis.
 */
export async function POST(request: Request) {
  const supabase = createClient();

  const parsed = reponseDevisSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { demandeId, reponse } = parsed.data;

  if (reponse === "accepte") {
    const { data: commandeId, error } = await supabase.rpc("accepter_devis", { p_demande: demandeId });
    if (error) return NextResponse.json({ error: error.message }, { status: 409 });
    return NextResponse.json({ ok: true, commandeId });
  }

  const { error } = await supabase.rpc("refuser_devis", { p_demande: demandeId });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
