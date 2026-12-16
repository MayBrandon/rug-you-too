import Link from "next/link";
import { SITE_NAME } from "@/lib/constants";
import { Button } from "@/components/ui/Button";
import { MenuMobile } from "./MenuMobile";
import { CartLink } from "@/components/panier/CartLink";
import { LangSwitch } from "./LangSwitch";
import { getI18n } from "@/lib/i18n/server";

export function Header() {
  const { t } = getI18n();
  const LIENS = [
    { href: "/boutique", label: t("nav.boutique") },
    { href: "/comment-ca-marche", label: t("nav.process") },
    { href: "/contact", label: t("nav.contact") },
  ];
  return (
    <header className="relative flex h-[72px] items-center justify-between border-b-[3px] border-accent-pink bg-base-800 px-5 md:h-[88px] md:px-8 xl:px-16">
      <Link href="/" className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt={SITE_NAME} className="h-[46px] w-auto max-w-none object-contain md:h-[56px]" />
      </Link>

      <nav className="hidden items-center gap-6 text-base font-semibold uppercase tracking-wide text-ink-muted xl:flex xl:gap-9">
        {LIENS.map((l) => (
          <Link key={l.href} href={l.href} className="hover:text-accent-pink">
            {l.label}
          </Link>
        ))}
      </nav>

      <div className="hidden items-center gap-4 xl:flex">
        <LangSwitch />
        <CartLink />
        <Button href="/devis" variant="teal">
          {t("nav.devis")}
        </Button>
      </div>

      <div className="flex items-center gap-2 xl:hidden">
      <LangSwitch />
      <CartLink />
      <MenuMobile liens={LIENS} />
      </div>
    </header>
  );
}
