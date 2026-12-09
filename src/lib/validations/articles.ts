import { z } from "zod";

const CATEGORIES = ["voiture", "sol", "mur", "bureau"] as const;

export const articleCreateSchema = z.object({
  nom: z.string().trim().min(1, "Le nom est requis").max(120),
  description: z.string().trim().max(2000).optional().default(""),
  prix: z.coerce.number().nonnegative("Le prix ne peut pas être négatif"),
  categories: z.array(z.enum(CATEGORIES)).default([]),
  images: z.array(z.string().url()).max(8).default([]),
});
export type ArticleCreateInput = z.infer<typeof articleCreateSchema>;

export const articleUpdateSchema = z.object({
  nom: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(2000).optional(),
  prix: z.coerce.number().nonnegative().optional(),
  categories: z.array(z.enum(CATEGORIES)).optional(),
  images: z.array(z.string().url()).max(8).optional(),
  actif: z.boolean().optional(),
});
export type ArticleUpdateInput = z.infer<typeof articleUpdateSchema>;
