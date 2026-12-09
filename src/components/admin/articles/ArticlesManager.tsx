"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { compresserImage } from "@/lib/compresser-image";
import type { CategorieTapis } from "@/types/database.types";

type Article = {
  id: string;
  nom: string;
  description: string | null;
  prix: number;
  categories: CategorieTapis[];
  images: string[];
  actif: boolean;
};

const CATEGORIES_CHOIX: { slug: CategorieTapis; label: string }[] = [
  { slug: "voiture", label: "Voiture" },
  { slug: "sol", label: "Sol" },
  { slug: "mur", label: "Mur" },
  { slug: "bureau", label: "Bureau" },
];

function basculer(liste: CategorieTapis[], slug: CategorieTapis): CategorieTapis[] {
  return liste.includes(slug) ? liste.filter((c) => c !== slug) : [...liste, slug];
}

function ChoixCategories({ valeur, onChange }: { valeur: CategorieTapis[]; onChange: (v: CategorieTapis[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {CATEGORIES_CHOIX.map((c) => {
        const actif = valeur.includes(c.slug);
        return (
          <button
            key={c.slug}
            type="button"
            aria-pressed={actif}
            onClick={() => onChange(basculer(valeur, c.slug))}
            className={`border px-3 py-2 text-xs font-bold uppercase ${
              actif ? "border-accent-teal bg-accent-teal text-base-950" : "border-base-600 text-ink-muted hover:border-accent-pink"
            }`}
          >
            {c.label}
          </button>
        );
      })}
    </div>
  );
}

const CHAMP =
  "border border-base-600 bg-base-950 p-2 text-base focus:border-accent-pink focus:outline-none";

async function envoyerPhotos(fichiers: FileList): Promise<{ urls: string[]; erreur: string | null }> {
  const supabase = createClient();
  const urls: string[] = [];
  for (const original of Array.from(fichiers)) {
    if (original.size > 25 * 1024 * 1024) return { urls, erreur: `"${original.name}" dépasse 25 Mo.` };
    const file = await compresserImage(original, 2000);
    const nom = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const chemin = `${Date.now()}-${nom}`;
    const { error } = await supabase.storage.from("articles").upload(chemin, file, { upsert: false });
    if (error) return { urls, erreur: error.message };
    urls.push(supabase.storage.from("articles").getPublicUrl(chemin).data.publicUrl);
  }
  return { urls, erreur: null };
}

export function ArticlesManager({ articles }: { articles: Article[] }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [nom, setNom] = useState("");
  const [description, setDescription] = useState("");
  const [prix, setPrix] = useState("");
  const [categories, setCategories] = useState<CategorieTapis[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function ajouterPhotos(fichiers: FileList | null) {
    if (!fichiers || fichiers.length === 0) return;
    setErreur(null);
    setEnvoi(true);
    const { urls, erreur: err } = await envoyerPhotos(fichiers);
    setImages((prev) => [...prev, ...urls].slice(0, 8));
    if (err) setErreur(err);
    setEnvoi(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function creer() {
    setErreur(null);
    setEnvoi(true);
    const res = await fetch("/api/admin/articles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nom, description, prix, categories, images }),
    });
    setEnvoi(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setErreur(body?.error?.fieldErrors?.nom?.[0] ?? body?.error?.fieldErrors?.prix?.[0] ?? (typeof body?.error === "string" ? body.error : "Impossible d'ajouter l'article."));
      return;
    }
    setNom("");
    setDescription("");
    setPrix("");
    setCategories([]);
    setImages([]);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3 border border-base-600 bg-base-800 p-5">
        <h2 className="font-display text-xl">Ajouter un article</h2>
        <div className="flex flex-wrap gap-3">
          <label className="flex flex-1 flex-col gap-1 text-xs text-ink-faint">
            Nom
            <input value={nom} onChange={(e) => setNom(e.target.value)} className={CHAMP} placeholder="Ex : Tapis rond Néon" />
          </label>
          <label className="flex w-32 flex-col gap-1 text-xs text-ink-faint">
            Prix (€)
            <input value={prix} onChange={(e) => setPrix(e.target.value)} inputMode="decimal" className={CHAMP} />
          </label>
        </div>
        <div className="flex flex-col gap-1 text-xs text-ink-faint">
          Catégories (plusieurs possibles)
          <ChoixCategories valeur={categories} onChange={setCategories} />
        </div>
        <label className="flex flex-col gap-1 text-xs text-ink-faint">
          Description
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className={CHAMP} />
        </label>

        <div className="flex flex-wrap items-center gap-3">
          {images.map((url) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={url} src={url} alt="" className="h-20 w-20 object-cover" />
          ))}
          <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => ajouterPhotos(e.target.files)} />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={envoi || images.length >= 8}
            className="border border-dashed border-base-600 px-4 py-6 text-sm text-ink-faint hover:border-accent-pink"
          >
            {envoi ? "Envoi…" : "+ Photos"}
          </button>
        </div>

        {erreur && <p className="text-sm text-accent-pink">{erreur}</p>}
        <button
          type="button"
          onClick={creer}
          disabled={envoi || !nom.trim() || !prix}
          className="w-fit bg-accent-teal px-4 py-2 text-sm font-bold uppercase text-base-950 disabled:opacity-40"
        >
          Mettre en ligne
        </button>
      </div>

      <div className="flex flex-col gap-3">
        {articles.map((a) => (
          <ArticleLigne key={a.id} article={a} />
        ))}
        {articles.length === 0 && <p className="text-ink-faint">Aucun article pour l&apos;instant.</p>}
      </div>
    </div>
  );
}

function ArticleLigne({ article }: { article: Article }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [edition, setEdition] = useState(false);
  const [nom, setNom] = useState(article.nom);
  const [description, setDescription] = useState(article.description ?? "");
  const [prix, setPrix] = useState(String(article.prix));
  const [categories, setCategories] = useState<CategorieTapis[]>(article.categories ?? []);
  const [images, setImages] = useState<string[]>(article.images);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function maj(corps: Record<string, unknown>): Promise<boolean> {
    setErreur(null);
    const res = await fetch(`/api/admin/articles/${article.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corps),
    });
    if (!res.ok) {
      setErreur("Modification impossible.");
      return false;
    }
    router.refresh();
    return true;
  }

  async function ajouterPhotos(fichiers: FileList | null) {
    if (!fichiers || fichiers.length === 0) return;
    setErreur(null);
    setEnvoi(true);
    const { urls, erreur: err } = await envoyerPhotos(fichiers);
    setImages((prev) => [...prev, ...urls].slice(0, 8));
    if (err) setErreur(err);
    setEnvoi(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function enregistrer() {
    setEnvoi(true);
    const ok = await maj({ nom, description, prix, categories, images });
    setEnvoi(false);
    if (ok) setEdition(false);
  }

  function annuler() {
    setNom(article.nom);
    setDescription(article.description ?? "");
    setPrix(String(article.prix));
    setCategories(article.categories ?? []);
    setImages(article.images);
    setErreur(null);
    setEdition(false);
  }

  async function supprimer() {
    if (!window.confirm(`Supprimer « ${article.nom} » ?`)) return;
    const res = await fetch(`/api/admin/articles/${article.id}`, { method: "DELETE" });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setErreur(body?.error ?? "Suppression impossible.");
      return;
    }
    router.refresh();
  }

  if (edition) {
    return (
      <div className="flex flex-col gap-3 border-2 border-accent-teal bg-base-800 p-4 text-sm">
        <div className="flex flex-wrap gap-3">
          <label className="flex flex-1 flex-col gap-1 text-xs text-ink-faint">
            Nom
            <input value={nom} onChange={(e) => setNom(e.target.value)} className={CHAMP} />
          </label>
          <label className="flex w-32 flex-col gap-1 text-xs text-ink-faint">
            Prix (€)
            <input value={prix} onChange={(e) => setPrix(e.target.value)} inputMode="decimal" className={CHAMP} />
          </label>
        </div>
        <div className="flex flex-col gap-1 text-xs text-ink-faint">
          Catégories (plusieurs possibles)
          <ChoixCategories valeur={categories} onChange={setCategories} />
        </div>
        <label className="flex flex-col gap-1 text-xs text-ink-faint">
          Description
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} className={CHAMP} />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          {images.map((url) => (
            <div key={url} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="h-20 w-20 object-cover" />
              <button
                type="button"
                aria-label="Retirer la photo"
                onClick={() => setImages((l) => l.filter((u) => u !== url))}
                className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-accent-pink text-xs font-bold text-base-950"
              >
                ×
              </button>
            </div>
          ))}
          <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => ajouterPhotos(e.target.files)} />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={envoi || images.length >= 8}
            className="border border-dashed border-base-600 px-4 py-6 text-sm text-ink-faint hover:border-accent-pink"
          >
            {envoi ? "Envoi…" : "+ Photos"}
          </button>
        </div>
        {erreur && <p className="text-sm text-accent-pink">{erreur}</p>}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={enregistrer}
            disabled={envoi || !nom.trim() || !prix}
            className="bg-accent-teal px-4 py-2 text-xs font-bold uppercase text-base-950 disabled:opacity-40"
          >
            Enregistrer
          </button>
          <button type="button" onClick={annuler} className="border border-base-600 px-4 py-2 text-xs uppercase hover:border-accent-pink">
            Annuler
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-4 border border-base-600 bg-base-800 p-4 text-sm">
      {article.images[0] ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={article.images[0]} alt="" className="h-16 w-16 object-cover" />
      ) : (
        <div className="flex h-16 w-16 items-center justify-center bg-base-700 text-xs text-ink-faint">Pas de photo</div>
      )}
      <div className="min-w-[140px] flex-1">
        <div className="font-semibold">{article.nom}</div>
        <div className="text-xs text-ink-faint">
          {article.actif ? "En ligne" : "Masqué"}
          {(article.categories ?? []).length > 0 ? ` · ${(article.categories ?? []).join(", ")}` : ""}
        </div>
      </div>
      <span className="font-display text-xl text-accent-gold">{article.prix} €</span>
      <button type="button" onClick={() => setEdition(true)} className="bg-accent-teal px-3 py-2 text-xs font-bold uppercase text-base-950">
        Modifier
      </button>
      <button type="button" onClick={() => maj({ actif: !article.actif })} className="border border-base-600 px-3 py-2 text-xs uppercase hover:border-accent-pink">
        {article.actif ? "Masquer" : "Afficher"}
      </button>
      <button type="button" onClick={supprimer} className="px-3 py-2 text-xs uppercase text-accent-pink hover:underline">
        Supprimer
      </button>
      {erreur && <p className="w-full text-xs text-accent-pink">{erreur}</p>}
    </div>
  );
}
