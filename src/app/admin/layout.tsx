import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

const NAV_ADMIN = [
  { href: "/admin", label: "Tableau de bord" },
  { href: "/admin/demandes", label: "Demandes" },
  { href: "/admin/produits", label: "Catalogue" },
  { href: "/admin/articles", label: "Boutique" },
  { href: "/admin/commandes", label: "Commandes" },
  { href: "/admin/livraison", label: "Livraison" },
  { href: "/admin/messages", label: "Messages" },
  { href: "/admin/ambiance", label: "Ambiance" },
];

/**
 * Le middleware (src/middleware.ts) vérifie déjà qu'un utilisateur est
 * connecté avant d'arriver ici. Ce layout ajoute le contrôle métier :
 * seul un profil avec role = 'admin' peut voir /admin/*.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/auth/connexion?next=/admin");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") redirect("/");

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl flex-col gap-6 px-4 py-6 md:flex-row md:gap-8 md:px-8 md:py-10">
      <aside className="w-full shrink-0 md:w-56">
        <nav className="flex flex-row flex-wrap gap-1 md:flex-col">
          {NAV_ADMIN.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="px-3 py-2 text-sm font-semibold uppercase tracking-wide text-ink-faint transition-colors hover:bg-base-800 hover:text-ink-light"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
