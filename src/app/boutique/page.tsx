import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const FILTRES = [
  { slug: "", label: "Tout" },
  { slug: "voiture", label: "Voiture" },
  { slug: "sol", label: "Sol" },
  { slug: "mur", label: "Mur" },
  { slug: "bureau", label: "Bureau" },
];

export default async function BoutiquePage({ searchParams }: { searchParams: { categorie?: string } }) {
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
      <h1 className="font-display text-4xl uppercase">Boutique</h1>
      <div className="flex flex-wrap gap-2">
        {FILTRES.map((f) => (
          <Link
            key={f.slug}
            href={f.slug ? `/boutique?categorie=${f.slug}` : "/boutique"}
            className={`border px-4 py-2 text-sm font-bold uppercase ${
              filtre === f.slug ? "border-accent-pink bg-accent-pink text-base-950" : "border-base-600 text-ink-muted hover:border-accent-pink"
            }`}
          >
            {f.label}
          </Link>
        ))}
      </div>
      {!articles?.length && (
        <p className="text-ink-faint">
          Aucun article pour l&apos;instant. En attendant, tu peux{" "}
          <Link href="/devis" className="text-accent-teal hover:underline">
            demander un tapis sur mesure
          </Link>
          .
        </p>
      )}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {articles.map((a) => (
          <Link key={a.id} href={`/boutique/${a.slug}`} className="group flex flex-col gap-3 border border-base-600 bg-base-800 p-4">
            {a.images[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={a.images[0]} alt={a.nom} className={`aspect-square w-full object-cover ${a.vendu ? "opacity-50" : ""}`} />
            ) : (
              <div className="flex aspect-square w-full items-center justify-center bg-base-700 text-sm text-ink-faint">Photo à venir</div>
            )}
            {((a.categories ?? []).length > 0 || a.stock === 0 || a.vendu || a.prix_barre != null || a.personnalisable) && (
              <div className="flex flex-wrap gap-2 text-[11px] font-bold uppercase">
                {(a.categories ?? []).map((c) => (
                  <span key={c} className="border border-accent-pink px-2 py-1 text-accent-pink">
                    {c}
                  </span>
                ))}
                {a.vendu ? (
                  <span className="bg-accent-gold px-2 py-1 text-base-950">Vendu</span>
                ) : (
                  <>
                    {a.stock === 0 && <span className="bg-accent-gold px-2 py-1 text-base-950">Épuisé</span>}
                    {a.prix_barre != null && <span className="bg-accent-pink px-2 py-1 text-base-950">Promo</span>}
                  </>
                )}
                {a.personnalisable && <span className="bg-accent-teal px-2 py-1 text-base-950">Personnalisable</span>}
              </div>
            )}
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-semibold group-hover:text-accent-pink">{a.nom}</span>
              <span className="flex items-baseline gap-2">
                {a.prix_barre != null && !a.vendu && <span className="text-sm text-ink-faint line-through">{a.prix_barre} €</span>}
                <span className="font-display text-xl text-accent-gold">{a.prix} €</span>
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
