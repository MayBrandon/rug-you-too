"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";

export default function InscriptionPage() {
  return (
    <Suspense fallback={null}>
      <InscriptionForm />
    </Suspense>
  );
}

function InscriptionForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/";

  const [nomComplet, setNomComplet] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [accepte, setAccepte] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [inscrit, setInscrit] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setEnvoi(true);
    setErreur(null);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { nom_complet: nomComplet },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        },
      });

      if (error) {
        setErreur(error.message);
        return;
      }

      // Si la confirmation email est désactivée sur le projet Supabase, la
      // session est déjà active : on peut enchaîner directement.
      if (data.session) {
        router.push(next);
        router.refresh();
        return;
      }

      setInscrit(true);
    } catch (err) {
      // Erreur réseau, client Supabase mal configuré (variables d'env
      // manquantes/invalides), etc. — sans ce filet, le bouton restait
      // bloqué sur "Création…" indéfiniment.
      setErreur(
        err instanceof Error
          ? `Erreur technique : ${err.message}`
          : "Une erreur inattendue est survenue."
      );
    } finally {
      setEnvoi(false);
    }
  }

  if (inscrit) {
    return (
      <div className="mx-auto max-w-md px-5 py-12 sm:px-8 sm:py-20 text-center">
        <h1 className="font-display text-3xl">Vérifie ta boîte mail</h1>
        <p className="mt-4 text-ink-muted">
          On t&apos;a envoyé un lien de confirmation pour activer ton compte.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-8 px-5 py-12 sm:px-8 sm:py-20">
      <h1 className="font-display text-3xl">Créer un compte</h1>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <input
          type="text"
          required
          placeholder="Nom complet"
          value={nomComplet}
          onChange={(e) => setNomComplet(e.target.value)}
          className="border border-base-600 bg-base-800 p-3 text-base focus:border-accent-pink focus:outline-none"
        />
        <input
          type="email"
          required
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="border border-base-600 bg-base-800 p-3 text-base focus:border-accent-pink focus:outline-none"
        />
        <input
          type="password"
          required
          minLength={6}
          placeholder="Mot de passe (6 caractères min.)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="border border-base-600 bg-base-800 p-3 text-base focus:border-accent-pink focus:outline-none"
        />
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" required checked={accepte} onChange={(e) => setAccepte(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[#2DE0C4]" />
          <span>
            J&apos;accepte les{" "}
            <Link href="/cgu" target="_blank" className="text-accent-teal underline">CGU</Link> et la{" "}
            <Link href="/confidentialite" target="_blank" className="text-accent-teal underline">politique de confidentialité</Link>.
          </span>
        </label>
        {erreur && <p className="text-sm text-accent-pink">{erreur}</p>}
        <Button variant="pink" className="w-full justify-center" disabled={envoi || !accepte}>
          {envoi ? "Création…" : "Créer mon compte"}
        </Button>
      </form>

      <p className="text-sm text-ink-faint">
        Déjà un compte ?{" "}
        <Link href={`/auth/connexion?next=${encodeURIComponent(next)}`} className="text-accent-pink">
          Connecte-toi
        </Link>
      </p>
    </div>
  );
}
