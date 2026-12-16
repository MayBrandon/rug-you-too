import { Button } from "@/components/ui/Button";
import { getI18n } from "@/lib/i18n/server";


export default function CommentCaMarchePage() {
  const { t } = getI18n();
  const ETAPES = ([1, 2, 3, 4, 5] as const).map((n) => ({ titre: t(`proc.${n}.t`), texte: t(`proc.${n}.x`) }));
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-10 px-5 py-12 sm:px-8 sm:py-20">
      <div className="flex flex-col gap-3 text-center">
        <span className="text-sm font-bold uppercase tracking-[2px] text-accent-pink">{t("proc.sur")}</span>
        <h1 className="font-display text-4xl">{t("proc.titre")}</h1>
      </div>

      <div className="flex flex-col gap-6">
        {ETAPES.map((etape) => (
          <div key={etape.titre} className="border-l-4 border-accent-teal bg-base-800 p-6">
            <h2 className="font-display text-xl">{etape.titre}</h2>
            <p className="mt-2 text-[15px] text-ink-muted">{etape.texte}</p>
          </div>
        ))}
      </div>

      <div className="flex justify-center">
        <Button href="/devis" variant="pink">
          {t("proc.cta")}
        </Button>
      </div>
    </div>
  );
}
