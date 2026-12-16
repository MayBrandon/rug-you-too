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
  personnalisable: boolean;
  stock: number | null;
  poids_g: number;
  note_rupture: string | null;
  prix_barre: number | null;
  vendu: boolean;
  nom_en: string | null;
  description_en: string | null;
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

function ChampsStock({
  personnalisable, setPersonnalisable, stock, setStock, poids, setPoids, note, setNote,
}: {
  personnalisable: boolean; setPersonnalisable: (v: boolean) => void;
  stock: string; setStock: (v: string) => void;
  poids: string; setPoids: (v: string) => void;
  note: string; setNote: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" checked={personnalisable} onChange={(e) => setPersonnalisable(e.target.checked)} className="h-5 w-5 accent-[#2DE0C4]" />
        Article personnalisable (le client peut écrire sa personnalisation)
      </label>
      <label className="flex w-full flex-col gap-1 text-xs text-ink-faint sm:w-72">
        Quantité en stock (laisse vide = pas de limite, 0 = épuisé)
        <input value={stock} onChange={(e) => setStock(e.target.value.replace(/[^0-9]/g, ""))} inputMode="numeric" className={CHAMP} placeholder="Ex : 5" />
      </label>
      <label className="flex w-full flex-col gap-1 text-xs text-ink-faint sm:w-72">
        Poids emballé en grammes (sert à calculer la livraison)
        <input value={poids} onChange={(e) => setPoids(e.target.value.replace(/[^0-9]/g, ""))} inputMode="numeric" className={CHAMP} placeholder="Ex : 1500" />
      </label>
      <label className="flex flex-col gap-1 text-xs text-ink-faint">
        Note affichée quand l&apos;article est épuisé (facultatif)
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className={CHAMP} placeholder="Ex : Retour en stock mi-janvier, écris-moi pour le réserver." />
      </label>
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
  const [personnalisable, setPersonnalisable] = useState(false);
  const [stock, setStock] = useState("");
  const [poids, setPoids] = useState("");
  const [noteRupture, setNoteRupture] = useState("");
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
      body: JSON.stringify({ nom, description, prix, categories, images, personnalisable, stock: stock === "" ? null : Number(stock), poidsG: poids === "" ? 0 : Number(poids), noteRupture }),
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
    setPersonnalisable(false);
    setStock("");
    setNoteRupture("");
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

        <ChampsStock personnalisable={personnalisable} setPersonnalisable={setPersonnalisable} stock={stock} setStock={setStock} poids={poids} setPoids={setPoids} note={noteRupture} setNote={setNoteRupture} />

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
  const [nomEn, setNomEn] = useState(article.nom_en ?? "");
  const [descriptionEn, setDescriptionEn] = useState(article.description_en ?? "");
  const [prix, setPrix] = useState(String(article.prix));
  const [categories, setCategories] = useState<CategorieTapis[]>(article.categories ?? []);
  const [images, setImages] = useState<string[]>(article.images);
  const [personnalisable, setPersonnalisable] = useState(article.personnalisable);
  const [stock, setStock] = useState(article.stock === null ? "" : String(article.stock));
  const [poids, setPoids] = useState(String(article.poids_g ?? 0));
  const [noteRupture, setNoteRupture] = useState(article.note_rupture ?? "");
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
    const ok = await maj({ nom, description, nomEn, descriptionEn, prix, categories, images, personnalisable, stock: stock === "" ? null : Number(stock), poidsG: poids === "" ? 0 : Number(poids), noteRupture });
    setEnvoi(false);
    if (ok) setEdition(false);
  }

  function annuler() {
    setNom(article.nom);
    setDescription(article.description ?? "");
    setNomEn(article.nom_en ?? "");
    setDescriptionEn(article.description_en ?? "");
    setPrix(String(article.prix));
    setCategories(article.categories ?? []);
    setImages(article.images);
    setPersonnalisable(article.personnalisable);
    setStock(article.stock === null ? "" : String(article.stock));
    setPoids(String(article.poids_g ?? 0));
    setNoteRupture(article.note_rupture ?? "");
    setErreur(null);
    setEdition(false);
  }

  async function basculerPromo() {
    if (article.prix_barre != null) {
      if (!window.confirm(`Retirer la promo ? Le prix revient à ${article.prix_barre} €.`)) return;
      await maj({ prix: article.prix_barre, prixBarre: null });
      return;
    }
    const saisie = window.prompt(`Nouveau prix en promo (€) — prix actuel : ${article.prix} €`);
    if (saisie === null) return;
    const nouveau = Number(saisie.replace(",", ".").trim());
    if (!Number.isFinite(nouveau) || nouveau < 0 || nouveau >= article.prix) {
      setErreur("Le prix promo doit être inférieur au prix actuel.");
      return;
    }
    await maj({ prix: nouveau, prixBarre: article.prix });
  }

  async function basculerVendu() {
    if (!article.vendu && !window.confirm(`Marquer « ${article.nom} » comme vendu ? Il ne pourra plus être commandé.`)) return;
    await maj({ vendu: !article.vendu });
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
        <label className="flex flex-col gap-1 text-xs text-ink-faint">
          Nom (anglais, facultatif)
          <input value={nomEn} onChange={(e) => setNomEn(e.target.value)} className={CHAMP} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-ink-faint">
          Description (anglais, facultatif)
          <textarea value={descriptionEn} onChange={(e) => setDescriptionEn(e.target.value)} rows={4} className={CHAMP} />
        </label>
        <ChampsStock personnalisable={personnalisable} setPersonnalisable={setPersonnalisable} stock={stock} setStock={setStock} poids={poids} setPoids={setPoids} note={noteRupture} setNote={setNoteRupture} />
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
          {article.personnalisable ? " · Personnalisable" : ""}
          {article.vendu ? " · Vendu" : article.stock === null ? "" : article.stock === 0 ? " · Épuisé" : ` · Stock : ${article.stock}`}
          {article.prix_barre != null ? " · En promo" : ""}
        </div>
      </div>
      <span className="flex flex-col items-end leading-tight">
        {article.prix_barre != null && <span className="text-xs text-ink-faint line-through">{article.prix_barre} €</span>}
        <span className="font-display text-xl text-accent-gold">{article.prix} €</span>
      </span>
      <button type="button" onClick={() => setEdition(true)} className="bg-accent-teal px-3 py-2 text-xs font-bold uppercase text-base-950">
        Modifier
      </button>
      <button
        type="button"
        onClick={basculerPromo}
        disabled={article.vendu}
        className={`px-3 py-2 text-xs font-bold uppercase disabled:opacity-40 ${article.prix_barre != null ? "bg-accent-pink text-base-950" : "border border-accent-pink text-accent-pink"}`}
      >
        {article.prix_barre != null ? "Retirer promo" : "Promo"}
      </button>
      <button
        type="button"
        onClick={basculerVendu}
        className={`px-3 py-2 text-xs font-bold uppercase ${article.vendu ? "bg-accent-gold text-base-950" : "border border-accent-gold text-accent-gold"}`}
      >
        {article.vendu ? "Remettre en vente" : "Vendu"}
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
