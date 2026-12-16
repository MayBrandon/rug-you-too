import { z } from "zod";

const CATEGORIES = ["voiture", "sol", "mur", "bureau"] as const;

export const articleCreateSchema = z.object({
  nom: z.string().trim().min(1, "Le nom est requis").max(120),
  description: z.string().trim().max(2000).optional().default(""),
  prix: z.coerce.number().nonnegative("Le prix ne peut pas être négatif"),
  categories: z.array(z.enum(CATEGORIES)).default([]),
  images: z.array(z.string().url()).max(8).default([]),
  personnalisable: z.boolean().default(false),
  stock: z.number().int().min(0).nullable().default(null),
  poidsG: z.number().int().min(0).max(100000).default(0),
  noteRupture: z.string().trim().max(500).optional().default(""),
});
export type ArticleCreateInput = z.infer<typeof articleCreateSchema>;

export const articleUpdateSchema = z.object({
  nom: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(2000).optional(),
  prix: z.coerce.number().nonnegative().optional(),
  categories: z.array(z.enum(CATEGORIES)).optional(),
  images: z.array(z.string().url()).max(8).optional(),
  personnalisable: z.boolean().optional(),
  stock: z.number().int().min(0).nullable().optional(),
  poidsG: z.number().int().min(0).max(100000).optional(),
  noteRupture: z.string().trim().max(500).optional(),
  nomEn: z.string().trim().max(120).optional(),
  descriptionEn: z.string().trim().max(2000).optional(),
  prixBarre: z.coerce.number().nonnegative().nullable().optional(),
  vendu: z.boolean().optional(),
  actif: z.boolean().optional(),
});
export type ArticleUpdateInput = z.infer<typeof articleUpdateSchema>;
