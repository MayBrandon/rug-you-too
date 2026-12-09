import Link from "next/link";
import { CATEGORIES, SITE_NAME } from "@/lib/constants";
import { Button } from "@/components/ui/Button";
import { CartLink } from "@/components/panier/CartLink";

const LIENS = [
  ...CATEGORIES.map((c) => ({ href: `/${c.slug}`, label: c.label })),
  { href: "/boutique", label: "Boutique" },
  { href: "/comment-ca-marche", label: "Le process" },
  { href: "/contact", label: "Contact" },
];

export function Header() {
  return (
    <header className="relative flex h-[72px] items-center justify-between border-b-[3px] border-accent-pink bg-base-800 px-5 md:h-[88px] md:px-8 xl:px-16">
      <Link href="/" className="flex items-center gap-3">
        <span className="flex h-[38px] w-[38px] -skew-x-[8deg] items-center justify-center bg-gradient-to-br from-accent-pink to-accent-violet md:h-[42px] md:w-[42px]">
          <span className="skew-x-[8deg] font-display text-xl text-base-950">R</span>
        </span>
        <span className="font-display text-xl uppercase md:text-2xl">{SITE_NAME}</span>
      </Link>

      <nav className="hidden items-center gap-6 text-base font-semibold uppercase tracking-wide text-ink-muted xl:flex xl:gap-9">
        {LIENS.map((l) => (
          <Link key={l.href} href={l.href} className="hover:text-accent-pink">
            {l.label}
          </Link>
        ))}
      </nav>

      <div className="hidden items-center gap-4 xl:flex">
        <CartLink />
        <Button href="/devis" variant="teal">
          Demander un devis
        </Button>
      </div>

      <div className="flex items-center gap-2 xl:hidden">
      <CartLink />
      <details className="group">
        <summary
          className="flex h-11 w-11 cursor-pointer list-none items-center justify-center border border-base-600 text-ink-light [&::-webkit-details-marker]:hidden"
          aria-label="Ouvrir le menu"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </summary>
        <nav className="absolute left-0 right-0 top-full z-50 flex flex-col gap-1 border-b-[3px] border-accent-pink bg-base-800 px-5 py-4 shadow-lg">
          {LIENS.map((l) => (
            <Link key={l.href} href={l.href} className="px-2 py-3 text-lg font-semibold uppercase tracking-wide text-ink-muted hover:text-accent-pink">
              {l.label}
            </Link>
          ))}
          <div className="pt-3">
            <Button href="/devis" variant="teal" className="w-full">
              Demander un devis
            </Button>
          </div>
        </nav>
      </details>
      </div>
    </header>
  );
}
