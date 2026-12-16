import Link from "next/link";
import { CATEGORIES } from "@/lib/constants";
import { getI18n } from "@/lib/i18n/server";

const BORDER_COLORS = ["border-accent-gold", "border-accent-pink", "border-accent-teal", "border-accent-violet"];

export function CategoryGrid() {
  const { t } = getI18n();
  return (
    <section className="flex flex-col gap-10 px-6 py-14 md:px-8 md:py-20 xl:px-16 xl:py-24">
      <div className="flex flex-col gap-3">
        <span className="text-sm font-bold uppercase tracking-[2px] text-accent-pink">{t("univers.sur")}</span>
        <h2 className="font-display text-4xl">{t("univers.titre")}</h2>
      </div>

      <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-4">
        {CATEGORIES.map((c, i) => (
          <Link
            key={c.slug}
            href={`/boutique?categorie=${c.slug}`}
            className={`flex flex-col gap-4 border-t-4 bg-base-800 p-5 ${BORDER_COLORS[i % BORDER_COLORS.length]}`}
          >
            <div className="flex h-[190px] items-center justify-center bg-base-700 text-sm font-semibold uppercase text-ink-faint">
              {t("univers.placeholder", { cat: t(`cat.${c.slug}`).toLowerCase() })}
            </div>
            <h3 className="font-display text-xl">{t(`cat.${c.slug}`)}</h3>
            <p className="text-[15px] text-ink-muted">{t(`cat.${c.slug}.desc`)}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
