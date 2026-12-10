"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

const CHAMP = "border border-base-600 bg-base-800 p-3 text-base text-ink-light focus:border-accent-pink focus:outline-none";

type Ligne = { poidsKg: string; prix: string };

export function LivraisonForm({ offerteDes, tarifs }: { offerteDes: string; tarifs: { poidsMaxG: number; prix: number }[] }) {
  const router = useRouter();
  const [seuil, setSeuil] = useState(offerteDes);
  const [lignes, setLignes] = useState<Ligne[]>(tarifs.map((t) => ({ poidsKg: String(t.poidsMaxG / 1000), prix: String(t.prix) })));
  const [envoi, setEnvoi] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null);

  function maj(i: number, champ: keyof Ligne, valeur: string) {
    setLignes((l) => l.map((x, j) => (j === i ? { ...x, [champ]: valeur.replace(",", ".").replace(/[^0-9.]/g, "") } : x)));
  }

  async function enregistrer() {
    setEnvoi(true);
    setMessage(null);
    const res = await fetch("/api/admin/livraison", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        offerteDes: seuil.trim() === "" ? null : Number(seuil),
        tarifs: lignes
          .filter((l) => l.poidsKg !== "" && l.prix !== "")
          .map((l) => ({ poidsMaxG: Math.round(Number(l.poidsKg) * 1000), prix: Number(l.prix) })),
      }),
    });
    setEnvoi(false);
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      setMessage({ ok: false, texte: typeof body?.error === "string" ? body.error : "Enregistrement impossible." });
      return;
    }
    setMessage({ ok: true, texte: "Enregistré." });
    router.refresh();
  }

  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <div className="flex flex-col gap-3 border border-base-600 bg-base-800 p-5">
        <h2 className="font-display text-xl">Livraison offerte</h2>
        <label className="flex flex-col gap-1 text-sm">
          À partir de combien d&apos;euros d&apos;achat ? (laisse vide = jamais offerte)
          <input value={seuil} onChange={(e) => setSeuil(e.target.value.replace(",", ".").replace(/[^0-9.]/g, ""))} inputMode="decimal" className={`${CHAMP} sm:w-60`} placeholder="Ex : 80" />
        </label>
      </div>

      <div className="flex flex-col gap-3 border border-base-600 bg-base-800 p-5">
        <h2 className="font-display text-xl">Tarifs selon le poids</h2>
        <p className="text-sm text-ink-muted">Pour chaque ligne : « jusqu&apos;à X kg, la livraison coûte Y € ». Mets ici tes tarifs Colissimo quand tu les connais.</p>
        {lignes.map((l, i) => (
          <div key={i} className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-xs text-ink-faint">
              Jusqu&apos;à (kg)
              <input value={l.poidsKg} onChange={(e) => maj(i, "poidsKg", e.target.value)} inputMode="decimal" className={`${CHAMP} w-28`} placeholder="1" />
            </label>
            <label className="flex flex-col gap-1 text-xs text-ink-faint">
              Prix (€)
              <input value={l.prix} onChange={(e) => maj(i, "prix", e.target.value)} inputMode="decimal" className={`${CHAMP} w-28`} placeholder="7.5" />
            </label>
            <button type="button" onClick={() => setLignes((x) => x.filter((_, j) => j !== i))} className="pb-3 text-sm text-accent-pink hover:underline">
              Retirer
            </button>
          </div>
        ))}
        <div>
          <Button type="button" variant="outline" onClick={() => setLignes((x) => [...x, { poidsKg: "", prix: "" }])}>
            + Ajouter une ligne
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <Button type="button" variant="pink" onClick={enregistrer} disabled={envoi}>
          {envoi ? "Enregistrement…" : "Enregistrer"}
        </Button>
        {message && <span className={message.ok ? "text-accent-teal" : "text-accent-pink"}>{message.texte}</span>}
      </div>
    </div>
  );
}
