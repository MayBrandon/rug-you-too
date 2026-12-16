import Link from "next/link";
import { CATEGORIES, SITE_NAME } from "@/lib/constants";
import { getI18n } from "@/lib/i18n/server";

export function Footer() {
  const { t } = getI18n();
  return (
    <footer className="flex flex-col gap-10 border-t-[3px] border-accent-pink bg-base-800 px-6 py-12 md:px-8 md:py-16 xl:px-16 text-ink-faint">
      <div className="flex flex-col justify-between gap-10 md:flex-row">
        <div className="flex max-w-[320px] flex-col gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt={SITE_NAME} className="h-14 w-auto max-w-full self-start object-contain" />
          <p className="text-[15px] leading-snug">
            {t("footer.slogan")}
          </p>
        </div>

        <div className="flex flex-wrap gap-10 md:gap-16">
          <div className="flex flex-col gap-3 text-[15px]">
            <span className="text-sm font-bold uppercase tracking-wide text-ink-light">{t("footer.categories")}</span>
            {CATEGORIES.map((c) => (
              <Link key={c.slug} href={`/boutique?categorie=${c.slug}`} className="hover:text-accent-pink">
                {t(`cat.${c.slug}`)}
              </Link>
            ))}
          </div>
          <div className="flex flex-col gap-3 text-[15px]">
            <span className="text-sm font-bold uppercase tracking-wide text-ink-light">{t("footer.navigation")}</span>
            <Link href="/comment-ca-marche" className="hover:text-accent-pink">{t("nav.process")}</Link>
            <Link href="/devis" className="hover:text-accent-pink">{t("nav.devisCourt")}</Link>
            <Link href="/boutique" className="hover:text-accent-pink">{t("nav.boutique")}</Link>
            <Link href="/contact" className="hover:text-accent-pink">{t("nav.contact")}</Link>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-base-600 pt-6 text-sm md:flex-row md:items-center md:justify-between">
        <span>
          © {new Date().getFullYear()} {SITE_NAME}
        </span>
        <nav className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/cgv" className="hover:text-accent-pink">{t("footer.cgv")}</Link>
          <Link href="/cgu" className="hover:text-accent-pink">{t("footer.cgu")}</Link>
          <Link href="/mentions-legales" className="hover:text-accent-pink">{t("footer.mentions")}</Link>
          <Link href="/confidentialite" className="hover:text-accent-pink">{t("footer.confidentialite")}</Link>
        </nav>
      </div>
    </footer>
  );
}
