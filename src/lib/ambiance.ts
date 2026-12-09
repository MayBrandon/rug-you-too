import { createClient } from "@/lib/supabase/server";
import { AMBIANCES, type Ambiance } from "@/lib/ambiance-config";

/** Ambiance active du site. En cas de souci (table absente…), on retombe sur "aucune". */
export async function getAmbiance(): Promise<Ambiance> {
  try {
    const supabase = createClient();
    const { data } = await supabase.from("reglages").select("valeur").eq("cle", "ambiance").maybeSingle();
    const valeur = data?.valeur;
    return (AMBIANCES as readonly string[]).includes(valeur ?? "") ? (valeur as Ambiance) : "aucune";
  } catch {
    return "aucune";
  }
}
