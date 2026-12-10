import { z } from "zod";

export const contactSchema = z.object({
  nom: z.string().trim().min(1, "Ton nom est requis").max(120),
  email: z.string().trim().email("Email invalide").max(200),
  telephone: z.string().trim().max(30).optional().default(""),
  sujet: z.string().trim().max(150).optional().default(""),
  message: z.string().trim().min(5, "Écris un petit message").max(3000),
  articleSlug: z.string().trim().max(200).optional().default(""),
  fichiers: z.array(z.string().max(300)).max(5).optional().default([]),
  // Champ piège : un humain ne le remplit jamais.
  site: z.string().max(0).optional().default(""),
});
export type ContactInput = z.infer<typeof contactSchema>;
