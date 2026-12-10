import Link from "next/link";
import { CATEGORIES, SITE_NAME } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="flex flex-col gap-10 border-t-[3px] border-accent-pink bg-base-800 px-6 py-12 md:px-8 md:py-16 xl:px-16 text-ink-faint">
      <div className="flex flex-col justify-between gap-10 md:flex-row">
        <div className="flex max-w-[320px] flex-col gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt={SITE_NAME} className="h-14 w-auto max-w-full self-start object-contain" />
          <p className="text-[15px] leading-snug">
            Tapis personnalisés pour voiture, sol, mur et bureau. Nom de domaine à définir.
          </p>
        </div>

        <div className="flex flex-wrap gap-10 md:gap-16">
          <div className="flex flex-col gap-3 text-[15px]">
            <span className="text-sm font-bold uppercase tracking-wide text-ink-light">Catégories</span>
            {CATEGORIES.map((c) => (
              <Link key={c.slug} href={`/boutique?categorie=${c.slug}`} className="hover:text-accent-pink">
                {c.label}
              </Link>
            ))}
          </div>
          <div className="flex flex-col gap-3 text-[15px]">
            <span className="text-sm font-bold uppercase tracking-wide text-ink-light">Navigation</span>
            <Link href="/comment-ca-marche" className="hover:text-accent-pink">Le process</Link>
            <Link href="/devis" className="hover:text-accent-pink">Devis</Link>
            <Link href="/boutique" className="hover:text-accent-pink">Boutique</Link>
            <Link href="/contact" className="hover:text-accent-pink">Contact</Link>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-base-600 pt-6 text-sm md:flex-row md:items-center md:justify-between">
        <span>
          © {new Date().getFullYear()} {SITE_NAME}
        </span>
        <nav className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/cgv" className="hover:text-accent-pink">CGV</Link>
          <Link href="/cgu" className="hover:text-accent-pink">CGU</Link>
          <Link href="/mentions-legales" className="hover:text-accent-pink">Mentions légales</Link>
          <Link href="/confidentialite" className="hover:text-accent-pink">Confidentialité</Link>
        </nav>
      </div>
    </footer>
  );
}
