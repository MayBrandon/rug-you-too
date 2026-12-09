import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { AjouterAuPanier } from "@/components/panier/AjouterAuPanier";

export const dynamic = "force-dynamic";

export default async function ArticlePage({ params }: { params: { slug: string } }) {
  const supabase = createClient();
  const { data: article } = await supabase
    .from("articles")
    .select("*")
    .eq("slug", params.slug)
    .eq("actif", true)
    .single();

  if (!article) notFound();

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-5 py-10 sm:px-8 sm:py-16">
      <Link href="/boutique" className="text-sm text-accent-teal hover:underline">
        ← Boutique
      </Link>
      <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
        <div className="flex flex-col gap-3">
          {article.images.length > 0 ? (
            article.images.map((url) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={url} src={url} alt={article.nom} className="w-full object-cover" />
            ))
          ) : (
            <div className="flex aspect-square w-full items-center justify-center bg-base-700 text-ink-faint">Photo à venir</div>
          )}
        </div>
        <div className="flex flex-col gap-6">
          <h1 className="font-display text-4xl uppercase">{article.nom}</h1>
          <span className="font-display text-3xl text-accent-gold">{article.prix} €</span>
          {article.description && <p className="whitespace-pre-line text-ink-muted">{article.description}</p>}
          <p className="text-sm text-ink-faint">Tufté main, fabriqué sur commande.</p>
          <AjouterAuPanier articleId={article.id} slug={article.slug} nom={article.nom} prix={article.prix} image={article.images[0] ?? null} />
        </div>
      </div>
    </div>
  );
}
