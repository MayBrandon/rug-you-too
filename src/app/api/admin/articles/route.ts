import { NextResponse } from "next/server";
import { verifierAdmin } from "@/lib/admin/verifier-admin";
import { articleCreateSchema } from "@/lib/validations/articles";

function slugify(texte: string) {
  return texte
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/** POST /api/admin/articles — ajoute un article à la boutique. */
export async function POST(request: Request) {
  const check = await verifierAdmin();
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });

  const parsed = articleCreateSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { nom, description, prix, categories, images, personnalisable, stock, noteRupture, poidsG } = parsed.data;
  const slug = `${slugify(nom) || "article"}-${Date.now().toString(36)}`;

  const { data, error } = await check.supabase
    .from("articles")
    .insert({ nom, slug, description: description || null, prix, categorie: categories[0] ?? null, categories, images, personnalisable, stock, poids_g: poidsG, note_rupture: noteRupture || null })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ article: data });
}
