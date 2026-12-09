export const AMBIANCES = ["aucune", "noel", "nouvel-an", "saint-valentin"] as const;
export type Ambiance = (typeof AMBIANCES)[number];

export const AMBIANCES_INFOS: Record<Ambiance, { label: string; description: string; message: string | null; lien: string; lienLabel: string; particule: string | null }> = {
  aucune: { label: "Aucune", description: "Le site garde ses couleurs habituelles.", message: null, lien: "/", lienLabel: "", particule: null },
  noel: {
    label: "Noël",
    description: "Rouge, vert et or, neige qui tombe et bandeau cadeau.",
    message: "Idées cadeaux de Noël : un tapis tufté main à son image",
    lien: "/boutique",
    lienLabel: "Voir la boutique",
    particule: "•",
  },
  "nouvel-an": {
    label: "Nouvel An",
    description: "Noir et or champagne, confettis et bandeau bonne année.",
    message: "Bonne année : commence 2027 avec un tapis à ton image",
    lien: "/devis",
    lienLabel: "Créer mon tapis",
    particule: "✦",
  },
  "saint-valentin": {
    label: "Saint-Valentin",
    description: "Rose et bordeaux, cœurs qui montent et bandeau cadeau.",
    message: "Saint-Valentin : offre un tapis personnalisé, fait main",
    lien: "/devis",
    lienLabel: "Créer son tapis",
    particule: "♥",
  },
};

