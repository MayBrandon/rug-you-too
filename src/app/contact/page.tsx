import { ContactForm } from "@/components/contact/ContactForm";

export const metadata = { title: "Contact — Rug You Too" };

export default function ContactPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8 px-5 py-12 sm:px-8 sm:py-20">
      <div className="flex flex-col gap-3">
        <span className="text-sm font-bold uppercase tracking-[2px] text-accent-pink">Contact</span>
        <h1 className="font-display text-4xl">Une question ? Écris-moi</h1>
        <p className="text-ink-muted">
          Pour un projet, un tarif ou un délai : laisse ton message, je te réponds par email ou par téléphone.
        </p>
      </div>
      <ContactForm />
    </div>
  );
}
