"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BoutonSupprimer } from "@/components/admin/BoutonSupprimer";

export type MessageData = {
  id: string;
  nom: string;
  email: string;
  telephone: string | null;
  sujet: string | null;
  message: string;
  traite: boolean;
  createdAt: string;
  images: { chemin: string; url: string | null; urlTelechargement: string | null }[];
};

export function MessageLigne({ m }: { m: MessageData }) {
  const router = useRouter();
  const [erreur, setErreur] = useState<string | null>(null);

  async function basculer() {
    setErreur(null);
    const res = await fetch(`/api/admin/messages/${m.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ traite: !m.traite }),
    });
    if (!res.ok) {
      setErreur("Modification impossible.");
      return;
    }
    router.refresh();
  }

  return (
    <div className={`flex flex-col gap-2 border bg-base-800 p-4 text-sm ${m.traite ? "border-base-600 opacity-70" : "border-accent-gold"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-semibold">
          {m.nom}
          {m.sujet ? <span className="ml-2 font-normal text-ink-muted">— {m.sujet}</span> : null}
        </div>
        <span className="text-xs text-ink-faint">
          {new Date(m.createdAt).toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
        </span>
      </div>
      <div className="flex flex-wrap gap-x-4 text-sm font-semibold text-accent-teal">
        <a href={`mailto:${m.email}`} className="hover:underline">{m.email}</a>
        {m.telephone && <a href={`tel:${m.telephone}`} className="hover:underline">{m.telephone}</a>}
      </div>
      <p className="whitespace-pre-line text-ink-muted">{m.message}</p>
      {m.images.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {m.images.map((img) =>
            img.url ? (
              <div key={img.chemin} className="flex flex-col gap-1">
                <a href={img.url} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt="Image jointe" className="h-28 w-28 object-cover" />
                </a>
                {img.urlTelechargement && (
                  <a href={img.urlTelechargement} className="text-xs text-accent-teal hover:underline">
                    Télécharger
                  </a>
                )}
              </div>
            ) : null
          )}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={basculer} className="border border-base-600 px-3 py-2 text-xs uppercase hover:border-accent-pink">
          {m.traite ? "Remettre à traiter" : "Marquer comme traité"}
        </button>
        <BoutonSupprimer url={`/api/admin/messages/${m.id}`} question="Supprimer ce message et ses images ?" />
      </div>
      {erreur && <p className="text-xs text-accent-pink">{erreur}</p>}
    </div>
  );
}
