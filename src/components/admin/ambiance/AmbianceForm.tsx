"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AMBIANCES, AMBIANCES_INFOS, type Ambiance } from "@/lib/ambiance-config";

export function AmbianceForm({ actuelle }: { actuelle: Ambiance }) {
  const router = useRouter();
  const [choix, setChoix] = useState<Ambiance>(actuelle);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  async function enregistrer(valeur: Ambiance) {
    setChoix(valeur);
    setErreur(null);
    setOk(false);
    setEnvoi(true);
    const res = await fetch("/api/admin/ambiance", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ambiance: valeur }),
    });
    setEnvoi(false);
    if (!res.ok) {
      setChoix(actuelle);
      setErreur("Impossible de changer l'ambiance. As-tu bien lancé le fichier SQL « AJOUTER_AMBIANCE » dans Supabase ?");
      return;
    }
    setOk(true);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {AMBIANCES.map((a) => (
          <button
            key={a}
            type="button"
            disabled={envoi}
            onClick={() => enregistrer(a)}
            aria-pressed={choix === a}
            className={`flex flex-col gap-1 border-2 bg-base-800 p-4 text-left transition-colors ${
              choix === a ? "border-accent-teal" : "border-base-600 hover:border-accent-pink"
            }`}
          >
            <span className="font-display text-xl">
              {AMBIANCES_INFOS[a].label}
              {choix === a && <span className="ml-2 text-sm text-accent-teal">Activée</span>}
            </span>
            <span className="text-sm text-ink-muted">{AMBIANCES_INFOS[a].description}</span>
          </button>
        ))}
      </div>
      {ok && <p className="text-sm text-accent-teal">Ambiance enregistrée : le site est à jour.</p>}
      {erreur && <p className="text-sm text-accent-pink">{erreur}</p>}
    </div>
  );
}
