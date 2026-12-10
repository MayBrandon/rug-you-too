"use client";

export function BoutonImprimer() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="bg-black px-5 py-3 text-sm font-bold uppercase text-white hover:bg-neutral-800"
    >
      Imprimer / Enregistrer en PDF
    </button>
  );
}
