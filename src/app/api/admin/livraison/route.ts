import { NextResponse } from "next/server";
import { z } from "zod";
import { verifierAdmin } from "@/lib/admin/verifier-admin";

const schema = z.object({
  offerteDes: z.number().nonnegative().nullable(),
  tarifs: z
    .array(z.object({ poidsMaxG: z.number().int().positive().max(100000), prix: z.number().nonnegative().max(10000) }))
    .max(30),
});

/** PUT /api/admin/livraison — enregistre le seuil de livraison offerte et la grille de tarifs par poids. */
export async function PUT(request: Request) {
  const check = await verifierAdmin();
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Vérifie les montants et les poids saisis." }, { status: 400 });

  const { offerteDes, tarifs } = parsed.data;
  const poids = tarifs.map((t) => t.poidsMaxG);
  if (new Set(poids).size !== poids.length) {
    return NextResponse.json({ error: "Deux lignes ont le même poids maximum." }, { status: 400 });
  }

  const { error: e1 } = await check.supabase
    .from("reglages")
    .upsert({ cle: "livraison_offerte_des", valeur: offerteDes === null ? "" : String(offerteDes), updated_at: new Date().toISOString() });
  if (e1) return NextResponse.json({ error: e1.message }, { status: 500 });

  const { error: e2 } = await check.supabase.from("tarifs_livraison").delete().gt("poids_max_g", 0);
  if (e2) return NextResponse.json({ error: e2.message }, { status: 500 });
  if (tarifs.length > 0) {
    const { error: e3 } = await check.supabase
      .from("tarifs_livraison")
      .insert(tarifs.map((t) => ({ poids_max_g: t.poidsMaxG, prix: t.prix })));
    if (e3) return NextResponse.json({ error: e3.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
