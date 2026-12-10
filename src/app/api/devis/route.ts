import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { demandeDevisSchema } from "@/lib/validations/devis";

/**
 * POST /api/devis
 * Crée une demande de devis, sans compte client : les coordonnées sont
 * saisies dans le configurateur. Le prix et le statut ne viennent jamais du
 * client : ils restent à 'nouvelle' et null jusqu'à ce qu'un admin les fixe.
 */
export async function POST(request: Request) {
  const parsed = demandeDevisSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    if (parsed.error.issues.some((i) => i.path[0] === "site")) return NextResponse.json({ demande: { id: "ok" } });
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { categorie, configuration, fichiersUrls, messageClient, client } = parsed.data;
  const supabase = createClient();

  const { data, error } = await supabase.rpc("creer_demande_devis", {
    p_data: {
      categorie,
      configuration,
      fichiers: fichiersUrls,
      message: messageClient,
      prenom: client.prenom,
      nom: client.nom,
      email: client.email,
      telephone: client.telephone,
    },
  });

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "Ta demande n'a pas pu être enregistrée." }, { status: 500 });
  }

  return NextResponse.json({ demande: { id: data } }, { status: 201 });
}
