"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";

export function PayerButton({ commandeId }: { commandeId: string }) {
  const { t } = useI18n();
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function payer() {
    setErreur(null);
    setEnvoi(true);
    try {
      const res = await fetch("/api/paiement/sumup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commandeId }),
      });
      const corps = await res.json().catch(() => null);
      if (!res.ok || !corps?.url) {
        setErreur(corps?.error ?? t("pay.erreur"));
        setEnvoi(false);
        return;
      }
      window.location.href = corps.url;
    } catch {
      setErreur(t("pay.connexion"));
      setEnvoi(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Button variant="pink" onClick={payer} disabled={envoi}>
        {envoi ? t("pay.redirection") : t("pay.bouton")}
      </Button>
      {erreur && <p className="text-sm text-accent-pink">{erreur}</p>}
    </div>
  );
}
