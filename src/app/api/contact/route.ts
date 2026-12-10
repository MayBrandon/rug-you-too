import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { contactSchema } from "@/lib/validations/contact";

/** POST /api/contact — enregistre un message du formulaire de contact. */
export async function POST(request: Request) {
  const parsed = contactSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    // Champ piège rempli : on répond OK sans rien enregistrer (robots).
    if (parsed.error.issues.some((i) => i.path[0] === "site")) return NextResponse.json({ ok: true });
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { nom, email, telephone, sujet, message, fichiers, articleSlug } = parsed.data;
  const supabase = createClient();

  // Formulaire d'un article : on joint automatiquement l'article concerné (nom + lien).
  let sujetFinal = sujet;
  let messageFinal = message;
  if (articleSlug) {
    const { data: article } = await supabase.from("articles").select("nom, prix").eq("slug", articleSlug).maybeSingle();
    if (article) {
      const origine = request.headers.get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "";
      sujetFinal = `Article : ${article.nom}`;
      messageFinal = `Article concerné : ${article.nom} (${article.prix} €)\n${origine}/boutique/${articleSlug}\n\n${message}`;
    }
  }

  const base = { nom, email, telephone: telephone || null, sujet: sujetFinal || null, message: messageFinal };
  let { error } = await supabase.from("messages_contact").insert({ ...base, fichiers });

  // Si la colonne des images n'existe pas encore en base, on enregistre quand
  // même le message : on ne perd jamais une vraie demande.
  if (error) {
    ({ error } = await supabase.from("messages_contact").insert(base));
  }

  if (error) {
    return NextResponse.json({ error: "Ton message n'a pas pu être enregistré, réessaie." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
