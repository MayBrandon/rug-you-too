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

  const { nom, email, telephone, sujet, message, fichiers } = parsed.data;
  const supabase = createClient();

  const base = { nom, email, telephone: telephone || null, sujet: sujet || null, message };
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
