import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CommandeForm } from "@/components/panier/CommandeForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Passer commande — Rug You Too" };

export default async function CommandePage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/connexion?next=/commande");

  const { data: profil } = await supabase.from("profiles").select("nom_complet, telephone").eq("id", user.id).single();

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8 px-5 py-10 sm:px-8 sm:py-16">
      <h1 className="font-display text-4xl">Passer commande</h1>
      <CommandeForm emailInitial={user.email ?? ""} telephoneInitial={profil?.telephone ?? ""} />
    </div>
  );
}
