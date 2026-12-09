import { NextResponse } from "next/server";
import { z } from "zod";
import { verifierAdmin } from "@/lib/admin/verifier-admin";

const schema = z.object({ traite: z.boolean() });

/** PATCH /api/admin/messages/[id] — marque un message comme traité / à traiter. */
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const check = await verifierAdmin();
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { error } = await check.supabase.from("messages_contact").update({ traite: parsed.data.traite }).eq("id", params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

/** DELETE /api/admin/messages/[id] — supprime le message et ses images. */
export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  const check = await verifierAdmin();
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });

  const { data: message } = await check.supabase.from("messages_contact").select("fichiers").eq("id", params.id).single();

  const { error } = await check.supabase.from("messages_contact").delete().eq("id", params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (message?.fichiers?.length) {
    await check.supabase.storage.from("contact-uploads").remove(message.fichiers);
  }
  return NextResponse.json({ ok: true });
}
