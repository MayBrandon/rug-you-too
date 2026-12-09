import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function CompteLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/auth/connexion?next=/compte");

  return <div className="mx-auto max-w-4xl px-5 py-8 sm:px-8 sm:py-12">{children}</div>;
}
