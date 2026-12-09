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

  const { nom, email, telephone, sujet, message } = parsed.data;
  const supabase = createClient();

  const { error } = await supabase.from("messages_contact").insert({
    nom,
    email,
    telephone: telephone || null,
    sujet: sujet || null,
    message,
  });

  if (error) {
    return NextResponse.json({ error: "Ton message n'a pas pu être enregistré, réessaie." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
