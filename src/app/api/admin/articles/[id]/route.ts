import { NextResponse } from "next/server";
import { verifierAdmin } from "@/lib/admin/verifier-admin";
import { articleUpdateSchema } from "@/lib/validations/articles";

/** PATCH /api/admin/articles/[id] — modifie un article (prix, photos, visibilité…). */
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const check = await verifierAdmin();
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });

  const parsed = articleUpdateSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { description, categories, noteRupture, poidsG, prixBarre, vendu, nomEn, descriptionEn, ...reste } = parsed.data;

  const { data, error } = await check.supabase
    .from("articles")
    .update({
      ...reste,
      ...(poidsG !== undefined ? { poids_g: poidsG } : {}),
      ...(noteRupture !== undefined ? { note_rupture: noteRupture || null } : {}),
      ...(categories !== undefined ? { categories, categorie: categories[0] ?? null } : {}),
      ...(description !== undefined ? { description: description || null } : {}),
      ...(nomEn !== undefined ? { nom_en: nomEn || null } : {}),
      ...(descriptionEn !== undefined ? { description_en: descriptionEn || null } : {}),
      ...(prixBarre !== undefined ? { prix_barre: prixBarre } : {}),
      // « Vendu » met le stock à 0 : la commande est bloquée aussi côté base de données
      ...(vendu !== undefined ? { vendu, stock: vendu ? 0 : null } : {}),
    })
    .eq("id", params.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ article: data });
}

/** DELETE /api/admin/articles/[id] */
export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  const check = await verifierAdmin();
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });

  const { error } = await check.supabase.from("articles").delete().eq("id", params.id);
  if (error) {
    return NextResponse.json(
      { error: "Impossible de supprimer : cet article a déjà été commandé. Masque-le plutôt." },
      { status: 409 }
    );
  }
  return NextResponse.json({ ok: true });
}
