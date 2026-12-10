/** Identité de l'entreprise (même entreprise qu'Atelier Brillance), reprise dans les pages légales. */
export const ENTREPRISE = {
  exploitant: "Brandon Mayingi",
  statut: "Entrepreneur individuel (micro-entrepreneur)",
  nomsCommerciaux: "Rug You Too, Atelier Brillance",
  siret: "842 967 176 00012",
  adresse: "429 rue Danielle Casanova, 80450 Camon, France",
  email: "atelier-brillance80@outlook.fr",
  tva: "TVA non applicable, article 293 B du Code général des impôts",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://rug-you-too.netlify.app",
  miseAJour: "9 décembre 2026",
} as const;
