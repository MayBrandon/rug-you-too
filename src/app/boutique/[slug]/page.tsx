import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { AjouterAuPanier } from "@/components/panier/AjouterAuPanier";
import { GalerieArticle } from "@/components/boutique/GalerieArticle";
import { ContactForm } from "@/components/contact/ContactForm";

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
        <GalerieArticle images={article.images} nom={article.nom} />
        <div className="flex flex-col gap-6">
          <h1 className="font-display text-4xl uppercase">{article.nom}</h1>
          <div className="flex flex-wrap items-baseline gap-3">
            {article.prix_barre != null && !article.vendu && (
              <>
                <span className="text-xl text-ink-faint line-through">{article.prix_barre} €</span>
                <span className="bg-accent-pink px-2 py-1 text-xs font-bold uppercase text-base-950">Promo</span>
              </>
            )}
            <span className="font-display text-3xl text-accent-gold">{article.prix} €</span>
            {article.vendu && <span className="bg-accent-gold px-2 py-1 text-xs font-bold uppercase text-base-950">Vendu</span>}
          </div>
          {article.description && <p className="whitespace-pre-line text-ink-muted">{article.description}</p>}
          {(article.categories ?? []).length > 0 && (
            <div className="flex flex-wrap gap-2 text-xs font-bold uppercase">
              {(article.categories ?? []).map((c) => (
                <span key={c} className="border border-accent-pink px-3 py-1 text-accent-pink">
                  {c}
                </span>
              ))}
            </div>
          )}
          {article.personnalisable && (
            <span className="w-fit bg-accent-teal px-3 py-1 text-xs font-bold uppercase text-base-950">Personnalisable</span>
          )}
          {article.vendu ? (
            <div className="flex flex-col gap-4 border-2 border-accent-gold bg-base-800 p-5">
              <p className="font-display text-xl text-accent-gold">Cet article est vendu</p>
              <p className="text-sm text-ink-muted">Tu aimes le modèle ? Je peux t&apos;en faire un autre, écris-moi.</p>
              <ContactForm
                articleSlug={article.slug}
                messageInitial={`Bonjour, l'article « ${article.nom} » est vendu. Pouvez-vous m'en faire un similaire ?`}
              />
            </div>
          ) : article.stock === 0 ? (
            <div className="flex flex-col gap-4 border-2 border-accent-gold bg-base-800 p-5">
              <p className="font-display text-xl text-accent-gold">Plus en stock</p>
              <p className="whitespace-pre-line text-sm text-ink-muted">
                {article.note_rupture || "Cet article n'est plus disponible pour le moment. Laisse-moi un message : je peux te le refaire ou te prévenir quand il revient."}
              </p>
              <ContactForm
                articleSlug={article.slug}
                messageInitial={`Bonjour, l'article « ${article.nom} » n'est plus en stock. Pouvez-vous me le refaire ou me prévenir de son retour ?`}
              />
            </div>
          ) : (
            <>
              <p className="text-sm text-ink-faint">Tufté main, fabriqué sur commande.</p>
              <AjouterAuPanier
                articleId={article.id}
                slug={article.slug}
                nom={article.nom}
                prix={article.prix}
                image={article.images[0] ?? null}
                personnalisable={article.personnalisable}
                stock={article.stock}
              />
              <details className="border border-base-600 bg-base-800 p-5">
                <summary className="cursor-pointer font-display text-lg uppercase text-accent-teal">
                  {article.personnalisable ? "Une demande spéciale sur cet article ?" : "Une question sur cet article ?"}
                </summary>
                <p className="mb-4 mt-3 text-sm text-ink-muted">
                  L&apos;article est automatiquement joint à ton message, pas besoin de capture ni de lien. Tu peux ajouter des photos.
                </p>
                <ContactForm articleSlug={article.slug} messageLabel="Ta demande" />
              </details>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
