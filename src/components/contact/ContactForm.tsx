"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { compresserImage } from "@/lib/compresser-image";
import { useI18n } from "@/lib/i18n/client";

const CHAMP =
  "border border-base-600 bg-base-800 p-3 text-base text-ink-light focus:border-accent-pink focus:outline-none";

export function ContactForm({
  sujetInitial = "",
  messageInitial = "",
  articleSlug = "",
  messageLabel,
}: {
  sujetInitial?: string;
  messageInitial?: string;
  articleSlug?: string;
  messageLabel?: string;
}) {
  const { t } = useI18n();
  const [valeurs, setValeurs] = useState({ nom: "", email: "", telephone: "", sujet: sujetInitial, message: messageInitial, site: "" });
  const [fichiers, setFichiers] = useState<{ chemin: string; nom: string }[]>([]);
  const [televersement, setTeleversement] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [envoye, setEnvoye] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  function maj(champ: keyof typeof valeurs, valeur: string) {
    setValeurs((v) => ({ ...v, [champ]: valeur }));
  }

  async function ajouterImages(liste: FileList | null) {
    if (!liste || liste.length === 0) return;
    setErreur(null);
    if (fichiers.length + liste.length > 5) {
      setErreur(t("cf.max5"));
      return;
    }
    setTeleversement(true);
    const supabase = createClient();
    const nouveaux: { chemin: string; nom: string }[] = [];
    for (const original of Array.from(liste)) {
      if (!original.type.startsWith("image/")) {
        setErreur(t("cf.pasImage", { nom: original.name }));
        continue;
      }
      const file = await compresserImage(original, 2400);
      const nomPropre = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const chemin = `contact/${crypto.randomUUID()}/${nomPropre}`;
      const { error } = await supabase.storage.from("contact-uploads").upload(chemin, file, { upsert: false });
      if (error) {
        setErreur(t("cf.echecEnvoi", { nom: original.name, raison: error.message }));
        continue;
      }
      nouveaux.push({ chemin, nom: original.name });
    }
    setFichiers((f) => [...f, ...nouveaux]);
    setTeleversement(false);
  }

  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    setErreur(null);
    setEnvoi(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...valeurs, articleSlug, fichiers: fichiers.map((f) => f.chemin) }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        const champs = body?.error?.fieldErrors as Record<string, string[]> | undefined;
        setErreur(
          (champs && Object.values(champs).flat()[0]) ||
            (typeof body?.error === "string" ? body.error : t("cf.impossible"))
        );
        return;
      }
      setEnvoye(true);
    } catch {
      setErreur(t("pay.connexion"));
    } finally {
      setEnvoi(false);
    }
  }

  if (envoye) {
    return (
      <div className="border-2 border-accent-teal bg-base-800 p-6">
        <p className="font-display text-2xl">{t("cf.envoye")}</p>
        <p className="mt-2 text-ink-muted">{t("cf.merci")}</p>
      </div>
    );
  }

  return (
    <form onSubmit={envoyer} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          {t("cf.nom")}
          <input required value={valeurs.nom} onChange={(e) => maj("nom", e.target.value)} className={CHAMP} autoComplete="name" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          {t("cf.email")}
          <input required type="email" value={valeurs.email} onChange={(e) => maj("email", e.target.value)} className={CHAMP} autoComplete="email" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          {t("cf.tel")}
          <input type="tel" value={valeurs.telephone} onChange={(e) => maj("telephone", e.target.value)} className={CHAMP} autoComplete="tel" />
        </label>
        {!articleSlug && (
          <label className="flex flex-col gap-1 text-sm">
            {t("cf.sujet")}
            <input value={valeurs.sujet} onChange={(e) => maj("sujet", e.target.value)} className={CHAMP} />
          </label>
        )}
      </div>
      <label className="flex flex-col gap-1 text-sm">
        {messageLabel ?? t("cf.message")}
        <textarea required rows={6} value={valeurs.message} onChange={(e) => maj("message", e.target.value)} className={CHAMP} />
      </label>
      <div className="flex flex-col gap-2 text-sm">
        <span>{t("cf.images")}</span>
        <input
          type="file"
          accept="image/*"
          multiple
          disabled={televersement || fichiers.length >= 5}
          onChange={(e) => {
            ajouterImages(e.target.files);
            e.target.value = "";
          }}
          className="text-base text-ink-muted file:mr-3 file:border file:border-base-600 file:bg-base-800 file:px-3 file:py-2 file:text-ink-light"
        />
        {televersement && <span className="text-ink-faint">{t("cf.envoiImages")}</span>}
        {fichiers.length > 0 && (
          <ul className="flex flex-col gap-1 text-ink-muted">
            {fichiers.map((f) => (
              <li key={f.chemin} className="flex items-center justify-between gap-3">
                <span className="truncate">{f.nom}</span>
                <button type="button" onClick={() => setFichiers((l) => l.filter((x) => x.chemin !== f.chemin))} className="text-xs uppercase text-accent-pink hover:underline">
                  {t("cf.retirer")}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="hidden" aria-hidden="true">
        <label>
          {t("cf.nePasRemplir")}
          <input tabIndex={-1} autoComplete="off" value={valeurs.site} onChange={(e) => maj("site", e.target.value)} />
        </label>
      </div>
      {erreur && <p className="text-sm text-accent-pink">{erreur}</p>}
      <div>
        <Button variant="teal" type="submit" disabled={envoi || televersement}>
          {envoi ? t("cf.envoi") : t("cf.envoyer")}
        </Button>
      </div>
    </form>
  );
}
