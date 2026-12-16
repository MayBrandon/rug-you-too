import { CommandeForm } from "@/components/panier/CommandeForm";
import { getI18n } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Passer commande — Rug You Too" };

export default function CommandePage() {
  const { t } = getI18n();
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8 px-5 py-10 sm:px-8 sm:py-16">
      <h1 className="font-display text-4xl">{t("cmd.titre")}</h1>
      <p className="-mt-4 text-ink-muted">{t("cmd.intro")}</p>
      <CommandeForm />
    </div>
  );
}
