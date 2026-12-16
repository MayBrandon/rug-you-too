import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import { textePour } from "@/lib/i18n/config";
import type { Cle } from "@/lib/i18n/messages";
import { AjouterAuPanier } from "@/components/panier/AjouterAuPanier";
import { GalerieArticle } from "@/components/boutique/GalerieArticle";
import { ContactForm } from "@/components/contact/ContactForm";

export const dynamic = "force-dynamic";

export default async function ArticlePage({ params }: { params: { slug: string } }) {
  const { t, prix, locale } = getI18n();
  const supabase = createClient();
  const { data: article } = await supabase
    .from("articles")
    .select("*")
    .eq("slug", params.slug)
    .eq("actif", true)
    .single();

  if (!article) notFound();
  const nom = textePour(locale, article.nom, article.nom_en);
  const description = textePour(locale, article.description ?? "", article.description_en);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-5 py-10 sm:px-8 sm:py-16">
      <Link href="/boutique" className="text-sm text-accent-teal hover:underline">
        {t("fiche.retour")}
      </Link>
      <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
        <GalerieArticle images={article.images} nom={nom} />
        <div className="flex flex-col gap-6">
          <h1 className="font-display text-4xl uppercase">{nom}</h1>
          <div className="flex flex-wrap items-baseline gap-3">
            {article.prix_barre != null && !article.vendu && (
              <>
                <span className="text-xl text-ink-faint line-through">{prix(article.prix_barre)}</span>
                <span className="bg-accent-pink px-2 py-1 text-xs font-bold uppercase text-base-950">{t("badge.promo")}</span>
              </>
            )}
            <span className="font-display text-3xl text-accent-gold">{prix(article.prix)}</span>
            {article.vendu && <span className="bg-accent-gold px-2 py-1 text-xs font-bold uppercase text-base-950">{t("badge.vendu")}</span>}
          </div>
          {t("devise.note") && <p className="-mt-3 text-xs text-ink-faint">{t("devise.note")}</p>}
          {description && <p className="whitespace-pre-line text-ink-muted">{description}</p>}
          {(article.categories ?? []).length > 0 && (
            <div className="flex flex-wrap gap-2 text-xs font-bold uppercase">
              {(article.categories ?? []).map((c) => (
                <span key={c} className="border border-accent-pink px-3 py-1 text-accent-pink">
                  {t(`cat.${c}` as Cle)}
                </span>
              ))}
            </div>
          )}
          {article.personnalisable && (
            <span className="w-fit bg-accent-teal px-3 py-1 text-xs font-bold uppercase text-base-950">{t("badge.perso")}</span>
          )}
          {article.vendu ? (
            <div className="flex flex-col gap-4 border-2 border-accent-gold bg-base-800 p-5">
              <p className="font-display text-xl text-accent-gold">{t("fiche.venduTitre")}</p>
              <p className="text-sm text-ink-muted">{t("fiche.venduTexte")}</p>
              <ContactForm
                articleSlug={article.slug}
                messageInitial={t("fiche.venduMessage", { nom })}
              />
            </div>
          ) : article.stock === 0 ? (
            <div className="flex flex-col gap-4 border-2 border-accent-gold bg-base-800 p-5">
              <p className="font-display text-xl text-accent-gold">{t("fiche.ruptureTitre")}</p>
              <p className="whitespace-pre-line text-sm text-ink-muted">
                {article.note_rupture || t("fiche.ruptureDefaut")}
              </p>
              <ContactForm
                articleSlug={article.slug}
                messageInitial={t("fiche.ruptureMessage", { nom })}
              />
            </div>
          ) : (
            <>
              <p className="text-sm text-ink-faint">{t("fiche.fabrication")}</p>
              <AjouterAuPanier
                articleId={article.id}
                slug={article.slug}
                nom={nom}
                prix={article.prix}
                image={article.images[0] ?? null}
                personnalisable={article.personnalisable}
                stock={article.stock}
              />
              <details className="border border-base-600 bg-base-800 p-5">
                <summary className="cursor-pointer font-display text-lg uppercase text-accent-teal">
                  {article.personnalisable ? t("fiche.questionPerso") : t("fiche.question")}
                </summary>
                <p className="mb-4 mt-3 text-sm text-ink-muted">
                  {t("fiche.questionAide")}
                </p>
                <ContactForm articleSlug={article.slug} messageLabel={t("fiche.votreDemande")} />
              </details>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
