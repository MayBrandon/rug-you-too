"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** Bouton de suppression avec confirmation. `apres` : page où aller ensuite (sinon la page se rafraîchit). */
export function BoutonSupprimer({ url, question, apres }: { url: string; question: string; apres?: string }) {
  const router = useRouter();
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function supprimer() {
    if (!window.confirm(question)) return;
    setEnvoi(true);
    setErreur(null);
    const res = await fetch(url, { method: "DELETE" });
    setEnvoi(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setErreur(typeof body?.error === "string" ? body.error : "Suppression impossible.");
      return;
    }
    if (apres) router.push(apres);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-1">
      <button type="button" onClick={supprimer} disabled={envoi} className="w-fit px-3 py-2 text-xs uppercase text-accent-pink hover:underline disabled:opacity-50">
        {envoi ? "…" : "Supprimer"}
      </button>
      {erreur && <p className="text-xs text-accent-pink">{erreur}</p>}
    </div>
  );
}
