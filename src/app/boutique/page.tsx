import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import { textePour } from "@/lib/i18n/config";
import type { Cle } from "@/lib/i18n/messages";

export const dynamic = "force-dynamic";

const FILTRES: { slug: string; cle: Cle }[] = [
  { slug: "", cle: "cat.tout" },
  { slug: "voiture", cle: "cat.voiture" },
  { slug: "sol", cle: "cat.sol" },
  { slug: "mur", cle: "cat.mur" },
  { slug: "bureau", cle: "cat.bureau" },
];

export default async function BoutiquePage({ searchParams }: { searchParams: { categorie?: string } }) {
  const { t, prix, locale } = getI18n();
  const filtre = FILTRES.some((f) => f.slug === searchParams.categorie) ? (searchParams.categorie ?? "") : "";
  const supabase = createClient();
  const { data: tous } = await supabase
    .from("articles")
    .select("*")
    .eq("actif", true)
    .order("ordre", { ascending: true })
    .order("created_at", { ascending: false });
  const articles = filtre ? (tous ?? []).filter((a) => (a.categories ?? []).includes(filtre as never)) : (tous ?? []);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-10 sm:px-8 sm:py-16">
      <h1 className="font-display text-4xl uppercase">{t("boutique.titre")}</h1>
      <div className="flex flex-wrap gap-2">
        {FILTRES.map((f) => (
          <Link
            key={f.slug}
            href={f.slug ? `/boutique?categorie=${f.slug}` : "/boutique"}
            className={`border px-4 py-2 text-sm font-bold uppercase ${
              filtre === f.slug ? "border-accent-pink bg-accent-pink text-base-950" : "border-base-600 text-ink-muted hover:border-accent-pink"
            }`}
          >
            {t(f.cle)}
          </Link>
        ))}
      </div>
      {!articles?.length && (
        <p className="text-ink-faint">
          {t("boutique.vide1")}{" "}
          <Link href="/devis" className="text-accent-teal hover:underline">
            {t("boutique.vide2")}
          </Link>
          .
        </p>
      )}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {articles.map((a) => (
          <Link key={a.id} href={`/boutique/${a.slug}`} className="group flex flex-col gap-3 border border-base-600 bg-base-800 p-4">
            {a.images[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={a.images[0]} alt={textePour(locale, a.nom, a.nom_en)} className={`aspect-square w-full object-cover ${a.vendu ? "opacity-50" : ""}`} />
            ) : (
              <div className="flex aspect-square w-full items-center justify-center bg-base-700 text-sm text-ink-faint">{t("boutique.photo")}</div>
            )}
            {((a.categories ?? []).length > 0 || a.stock === 0 || a.vendu || a.prix_barre != null || a.personnalisable) && (
              <div className="flex flex-wrap gap-2 text-[11px] font-bold uppercase">
                {(a.categories ?? []).map((c) => (
                  <span key={c} className="border border-accent-pink px-2 py-1 text-accent-pink">
                    {t(`cat.${c}` as Cle)}
                  </span>
                ))}
                {a.vendu ? (
                  <span className="bg-accent-gold px-2 py-1 text-base-950">{t("badge.vendu")}</span>
                ) : (
                  <>
                    {a.stock === 0 && <span className="bg-accent-gold px-2 py-1 text-base-950">{t("badge.epuise")}</span>}
                    {a.prix_barre != null && <span className="bg-accent-pink px-2 py-1 text-base-950">{t("badge.promo")}</span>}
                  </>
                )}
                {a.personnalisable && <span className="bg-accent-teal px-2 py-1 text-base-950">{t("badge.perso")}</span>}
              </div>
            )}
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-semibold group-hover:text-accent-pink">{textePour(locale, a.nom, a.nom_en)}</span>
              <span className="flex items-baseline gap-2">
                {a.prix_barre != null && !a.vendu && <span className="text-sm text-ink-faint line-through">{prix(a.prix_barre)}</span>}
                <span className="font-display text-xl text-accent-gold">{prix(a.prix)}</span>
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
