import { NextResponse } from "next/server";
import { z } from "zod";
import { verifierAdmin } from "@/lib/admin/verifier-admin";
import { AMBIANCES } from "@/lib/ambiance-config";

const schema = z.object({ ambiance: z.enum(AMBIANCES) });

/** PUT /api/admin/ambiance — change l'ambiance saisonnière du site. */
export async function PUT(request: Request) {
  const check = await verifierAdmin();
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { error } = await check.supabase
    .from("reglages")
    .upsert({ cle: "ambiance", valeur: parsed.data.ambiance, updated_at: new Date().toISOString() });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
