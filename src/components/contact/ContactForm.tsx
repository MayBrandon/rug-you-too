"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";

const CHAMP =
  "border border-base-600 bg-base-800 p-3 text-base text-ink-light focus:border-accent-pink focus:outline-none";

export function ContactForm() {
  const [valeurs, setValeurs] = useState({ nom: "", email: "", telephone: "", sujet: "", message: "", site: "" });
  const [envoi, setEnvoi] = useState(false);
  const [envoye, setEnvoye] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  function maj(champ: keyof typeof valeurs, valeur: string) {
    setValeurs((v) => ({ ...v, [champ]: valeur }));
  }

  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    setErreur(null);
    setEnvoi(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(valeurs),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        const champs = body?.error?.fieldErrors as Record<string, string[]> | undefined;
        setErreur(
          (champs && Object.values(champs).flat()[0]) ||
            (typeof body?.error === "string" ? body.error : "Envoi impossible, réessaie.")
        );
        return;
      }
      setEnvoye(true);
    } catch {
      setErreur("Problème de connexion, réessaie.");
    } finally {
      setEnvoi(false);
    }
  }

  if (envoye) {
    return (
      <div className="border-2 border-accent-teal bg-base-800 p-6">
        <p className="font-display text-2xl">Message envoyé</p>
        <p className="mt-2 text-ink-muted">Merci, je te réponds dès que possible.</p>
      </div>
    );
  }

  return (
    <form onSubmit={envoyer} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          Nom
          <input required value={valeurs.nom} onChange={(e) => maj("nom", e.target.value)} className={CHAMP} autoComplete="name" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Email
          <input required type="email" value={valeurs.email} onChange={(e) => maj("email", e.target.value)} className={CHAMP} autoComplete="email" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Téléphone (facultatif)
          <input type="tel" value={valeurs.telephone} onChange={(e) => maj("telephone", e.target.value)} className={CHAMP} autoComplete="tel" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Sujet (facultatif)
          <input value={valeurs.sujet} onChange={(e) => maj("sujet", e.target.value)} className={CHAMP} />
        </label>
      </div>
      <label className="flex flex-col gap-1 text-sm">
        Message
        <textarea required rows={6} value={valeurs.message} onChange={(e) => maj("message", e.target.value)} className={CHAMP} />
      </label>
      <div className="hidden" aria-hidden="true">
        <label>
          Ne pas remplir
          <input tabIndex={-1} autoComplete="off" value={valeurs.site} onChange={(e) => maj("site", e.target.value)} />
        </label>
      </div>
      {erreur && <p className="text-sm text-accent-pink">{erreur}</p>}
      <div>
        <Button variant="teal" type="submit" disabled={envoi}>
          {envoi ? "Envoi…" : "Envoyer"}
        </Button>
      </div>
    </form>
  );
}
