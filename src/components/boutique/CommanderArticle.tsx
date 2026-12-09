"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useUser } from "@/hooks/useUser";
import { Button } from "@/components/ui/Button";

export function CommanderArticle({ articleId, slug }: { articleId: string; slug: string }) {
  const router = useRouter();
  const { user } = useUser();
  const [adresse, setAdresse] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  if (!user) {
    return (
      <Button href={`/auth/connexion?next=/boutique/${slug}`} variant="teal">
        Se connecter pour commander
      </Button>
    );
  }

  async function commander() {
    setErreur(null);
    setEnvoi(true);
    const supabase = createClient();
    const { error } = await supabase.rpc("commander_article", { p_article: articleId, p_adresse: adresse });
    setEnvoi(false);
    if (error) {
      setErreur(error.message);
      return;
    }
    router.push("/compte/commandes");
  }

  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-xs text-ink-faint">
        Adresse de livraison
        <textarea
          value={adresse}
          onChange={(e) => setAdresse(e.target.value)}
          rows={3}
          className="border border-base-600 bg-base-950 p-2 text-[15px] text-ink-light focus:border-accent-pink focus:outline-none"
        />
      </label>
      {erreur && <p className="text-sm text-accent-pink">{erreur}</p>}
      <Button variant="teal" onClick={commander} disabled={envoi || !adresse.trim()}>
        {envoi ? "…" : "Commander"}
      </Button>
    </div>
  );
}
