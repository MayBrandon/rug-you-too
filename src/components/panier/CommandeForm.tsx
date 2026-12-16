"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePanier } from "@/lib/panier";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";
import { formatEuros } from "@/lib/i18n/config";

const CHAMP = "border border-base-600 bg-base-800 p-3 text-base text-ink-light focus:border-accent-pink focus:outline-none";

export function CommandeForm() {
  const router = useRouter();
  const { t, locale, prix } = useI18n();
  const { lignes, total, pret, vider } = usePanier();
  const [v, setV] = useState({ prenom: "", nom: "", adresse: "", telephone: "", email: "" });
  const [livraison, setLivraison] = useState<{ frais: number; offerteDes: number | null } | null>(null);
  const [cgv, setCgv] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const cle = JSON.stringify(lignes.map((l) => [l.articleId, l.quantite]));
  useEffect(() => {
    if (!pret || lignes.length === 0) return;
    createClient()
      .rpc("calculer_livraison", { p_items: lignes.map((l) => ({ article_id: l.articleId, quantite: l.quantite })) })
      .then(({ data, error }) => {
        const d = data as { frais: number; offerte_des: number | null } | null;
        if (error) setErreur(error.message);
        else if (d) setLivraison({ frais: Number(d.frais), offerteDes: d.offerte_des === null ? null : Number(d.offerte_des) });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pret, cle]);

  if (!pret) return <p className="text-ink-faint">{t("pc.chargement")}</p>;

  if (lignes.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-ink-muted">{t("pc.vide")}</p>
        <div>
          <Button href="/boutique" variant="teal">
            {t("pc.voirBoutique")}
          </Button>
        </div>
      </div>
    );
  }

  function maj(champ: keyof typeof v, valeur: string) {
    setV((x) => ({ ...x, [champ]: valeur }));
  }

  async function valider(e: React.FormEvent) {
    e.preventDefault();
    setErreur(null);
    setEnvoi(true);
    const supabase = createClient();
    const { data, error } = await supabase.rpc("creer_commande_panier", {
      p_items: lignes.map((l) => ({ article_id: l.articleId, quantite: l.quantite, personnalisation: l.personnalisation })),
      p_client: { prenom: v.prenom, nom: v.nom, telephone: v.telephone, email: v.email, adresse: v.adresse },
    });
    setEnvoi(false);
    if (error || !data) {
      setErreur(error?.message ?? t("cmd.erreur"));
      return;
    }
    vider();
    router.push(`/paiement/${data}`);
  }

  return (
    <form onSubmit={valider} className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          {t("cmd.prenom")}
          <input required value={v.prenom} onChange={(e) => maj("prenom", e.target.value)} className={CHAMP} autoComplete="given-name" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          {t("cmd.nom")}
          <input required value={v.nom} onChange={(e) => maj("nom", e.target.value)} className={CHAMP} autoComplete="family-name" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          {t("cmd.tel")}
          <input required type="tel" value={v.telephone} onChange={(e) => maj("telephone", e.target.value)} className={CHAMP} autoComplete="tel" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          {t("cmd.email")}
          <input required type="email" value={v.email} onChange={(e) => maj("email", e.target.value)} className={CHAMP} autoComplete="email" />
        </label>
      </div>
      <label className="flex flex-col gap-1 text-sm">
        {t("cmd.adresse")}
        <textarea required rows={3} value={v.adresse} onChange={(e) => maj("adresse", e.target.value)} className={CHAMP} placeholder={t("cmd.adressePlaceholder")} autoComplete="street-address" />
      </label>

      <div className="flex flex-col gap-2 border border-base-600 bg-base-800 p-4 text-sm">
        {lignes.map((l) => (
          <div key={l.articleId} className="flex justify-between gap-4">
            <span>
              {l.quantite} × {l.nom}
            </span>
            <span>{prix(l.prix * l.quantite)}</span>
          </div>
        ))}
        <div className="flex justify-between border-t border-base-600 pt-2">
          <span>{t("cmd.livraison")}</span>
          <span>{livraison === null ? "…" : livraison.frais === 0 ? t("cmd.offerte") : prix(livraison.frais)}</span>
        </div>
        {livraison && livraison.frais > 0 && livraison.offerteDes !== null && (
          <p className="text-xs text-accent-teal">{t("cmd.offerteDes", { prix: prix(livraison.offerteDes) })}</p>
        )}
        <div className="flex justify-between border-t border-base-600 pt-2 font-semibold">
          <span>{t("cmd.total")}</span>
          <span className="text-accent-gold">{prix(total + (livraison?.frais ?? 0))}</span>
        </div>
        {locale === "en" && (
          <p className="text-xs text-ink-faint">
            {t("devise.note")} ({formatEuros(total + (livraison?.frais ?? 0))})
          </p>
        )}
      </div>

      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" required checked={cgv} onChange={(e) => setCgv(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[#2DE0C4]" />
        <span>
          {t("cmd.cgv1")}{" "}
          <Link href="/cgv" target="_blank" className="text-accent-teal underline">
            {t("cmd.cgv2")}
          </Link>
          .
        </span>
      </label>

      {erreur && <p className="text-sm text-accent-pink">{erreur}</p>}
      <div className="flex flex-wrap items-center gap-4">
        <Button variant="pink" type="submit" disabled={envoi || !cgv}>
          {envoi ? "…" : t("cmd.continuer")}
        </Button>
        <Link href="/panier" className="text-sm text-accent-teal hover:underline">
          {t("cmd.retour")}
        </Link>
      </div>
    </form>
  );
}
