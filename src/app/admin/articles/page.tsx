import { createClient } from "@/lib/supabase/server";
import { ArticlesManager } from "@/components/admin/articles/ArticlesManager";

export const dynamic = "force-dynamic";

export default async function AdminArticlesPage() {
  const supabase = createClient();
  const { data: articles } = await supabase
    .from("articles")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl">Boutique — articles</h1>
      <ArticlesManager articles={articles ?? []} />
    </div>
  );
}
