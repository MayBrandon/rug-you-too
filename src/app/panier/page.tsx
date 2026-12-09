import { PanierContenu } from "@/components/panier/PanierContenu";

export const metadata = { title: "Panier — Rug You Too" };

export default function PanierPage() {
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8 px-5 py-10 sm:px-8 sm:py-16">
      <h1 className="font-display text-4xl">Mon panier</h1>
      <PanierContenu />
    </div>
  );
}
