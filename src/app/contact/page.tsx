import { ContactForm } from "@/components/contact/ContactForm";
import { getI18n } from "@/lib/i18n/server";

export const metadata = { title: "Contact — Rug You Too" };

export default function ContactPage() {
  const { t } = getI18n();
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8 px-5 py-12 sm:px-8 sm:py-20">
      <div className="flex flex-col gap-3">
        <span className="text-sm font-bold uppercase tracking-[2px] text-accent-pink">{t("contact.sur")}</span>
        <h1 className="font-display text-4xl">{t("contact.titre")}</h1>
        <p className="text-ink-muted">
          {t("contact.texte")}
        </p>
      </div>
      <ContactForm />
    </div>
  );
}
