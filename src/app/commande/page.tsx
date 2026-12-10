import { CommandeForm } from "@/components/panier/CommandeForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Passer commande — Rug You Too" };

export default function CommandePage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8 px-5 py-10 sm:px-8 sm:py-16">
      <h1 className="font-display text-4xl">Passer commande</h1>
      <p className="-mt-4 text-ink-muted">Pas besoin de compte : remplis tes coordonnées et passe au paiement.</p>
      <CommandeForm />
    </div>
  );
}
