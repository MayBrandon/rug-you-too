/**
 * Placeholder — à régénérer dès que le projet Supabase de Rug You Too existe :
 *
 *   npx supabase gen types typescript --project-id <project-ref> --schema public \
 *     > src/types/database.types.ts
 *
 * (ou `npm run supabase:types` avec SUPABASE_PROJECT_ID dans l'environnement)
 *
 * En attendant, ce fichier définit à la main la forme des tables créées par
 * les migrations dans supabase/migrations/, pour que le reste du code
 * (src/lib/supabase/*, composants) type-check correctement dès maintenant.
 */

export type UserRole = "client" | "admin";
export type CategorieTapis = "voiture" | "sol" | "mur" | "bureau";
export type TypeOption = "taille" | "forme" | "couleur" | "matiere";
export type StatutDevis =
  | "nouvelle"
  | "en_etude"
  | "devis_envoye"
  | "accepte"
  | "refuse"
  | "expire";
export type StatutCommande =
  | "en_attente_paiement"
  | "payee"
  | "en_production"
  | "expediee"
  | "livree"
  | "annulee";

// --- Chaque table est définie à plat (pas d'auto-référence via Database[...])
// pour que l'inférence générique de @supabase/postgrest-js reste simple. ---

type ProfileRow = {
  id: string;
  role: UserRole;
  nom_complet: string | null;
  telephone: string | null;
  created_at: string;
  updated_at: string;
}

type ProduitRow = {
  id: string;
  categorie: CategorieTapis;
  nom: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  prix_base: number | null;
  actif: boolean;
  ordre: number;
  created_at: string;
}

type OptionConfigurationRow = {
  id: string;
  categorie: CategorieTapis;
  type: TypeOption;
  label: string;
  valeur: string;
  supplement_prix: number;
  actif: boolean;
  ordre: number;
}

type DemandeDevisRow = {
  client_prenom: string | null;
  client_nom: string | null;
  client_email: string | null;
  client_telephone: string | null;
  id: string;
  client_id: string | null;
  categorie: CategorieTapis;
  produit_id: string | null;
  configuration: Record<string, string | string[]>;
  fichiers_urls: string[];
  message_client: string | null;
  statut: StatutDevis;
  prix_propose: number | null;
  delai_estime_jours: number | null;
  note_admin: string | null;
  created_at: string;
  updated_at: string;
}

type ArticleRow = {
  id: string;
  nom: string;
  slug: string;
  description: string | null;
  prix: number;
  categorie: CategorieTapis | null;
  categories: CategorieTapis[];
  personnalisable: boolean;
  stock: number | null;
  poids_g: number;
  note_rupture: string | null;
  prix_barre: number | null;
  nom_en: string | null;
  description_en: string | null;
  vendu: boolean;
  images: string[];
  actif: boolean;
  ordre: number;
  created_at: string;
  updated_at: string;
};

type MessageContactRow = {
  id: string;
  nom: string;
  email: string;
  telephone: string | null;
  sujet: string | null;
  message: string;
  traite: boolean;
  fichiers: string[];
  created_at: string;
};

type ReglageRow = {
  cle: string;
  valeur: string;
  updated_at: string;
};

type CommandeRow = {
  id: string;
  demande_devis_id: string | null;
  article_id: string | null;
  adresse_livraison: string | null;
  client_prenom: string | null;
  client_nom: string | null;
  client_telephone: string | null;
  client_email: string | null;
  lignes: { article_id: string; nom: string; prix: number; quantite: number; personnalisation?: string | null }[];
  frais_livraison: number;
  numero_facture: string | null;
  facture_le: string | null;
  sumup_checkout_id: string | null;
  sumup_checkout_url: string | null;
  client_id: string | null;
  prix_final: number;
  statut: StatutCommande;
  stripe_payment_link_id: string | null;
  stripe_payment_link_url: string | null;
  stripe_checkout_session_id: string | null;
  payee_le: string | null;
  numero_suivi: string | null;
  transporteur: string | null;
  created_at: string;
  updated_at: string;
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: Partial<ProfileRow> & Pick<ProfileRow, "id">;
        Update: Partial<ProfileRow>;
        Relationships: [];
      };
      produits: {
        Row: ProduitRow;
        Insert: Partial<ProduitRow>;
        Update: Partial<ProduitRow>;
        Relationships: [];
      };
      options_configuration: {
        Row: OptionConfigurationRow;
        Insert: Partial<OptionConfigurationRow>;
        Update: Partial<OptionConfigurationRow>;
        Relationships: [];
      };
      demandes_devis: {
        Row: DemandeDevisRow;
        Insert: Partial<DemandeDevisRow> & Pick<DemandeDevisRow, "categorie">;
        Update: Partial<DemandeDevisRow>;
        Relationships: [];
      };
      commandes: {
        Row: CommandeRow;
        Insert: Partial<CommandeRow> & Pick<CommandeRow, "prix_final">;
        Update: Partial<CommandeRow>;
        Relationships: [];
      };
      messages_contact: {
        Row: MessageContactRow;
        Insert: Partial<MessageContactRow> & Pick<MessageContactRow, "nom" | "email" | "message">;
        Update: Partial<MessageContactRow>;
        Relationships: [];
      };
      reglages: {
        Row: ReglageRow;
        Insert: Partial<ReglageRow> & Pick<ReglageRow, "cle" | "valeur">;
        Update: Partial<ReglageRow>;
        Relationships: [];
      };
      tarifs_livraison: {
        Row: { id: string; poids_max_g: number; prix: number };
        Insert: { id?: string; poids_max_g: number; prix: number };
        Update: Partial<{ poids_max_g: number; prix: number }>;
        Relationships: [];
      };
      articles: {
        Row: ArticleRow;
        Insert: Partial<ArticleRow> & Pick<ArticleRow, "nom" | "slug" | "prix">;
        Update: Partial<ArticleRow>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      creer_demande_devis: { Args: { p_data: Record<string, unknown> }; Returns: string };
      lire_devis: { Args: { p_id: string }; Returns: unknown };
      calculer_livraison: { Args: { p_items: { article_id: string; quantite: number }[] }; Returns: unknown };
      lire_facture: { Args: { p_id: string }; Returns: unknown };
      lire_commande: { Args: { p_id: string }; Returns: unknown };
      refuser_devis: { Args: { p_demande: string }; Returns: undefined };
      accepter_devis: { Args: { p_demande: string }; Returns: string };
      creer_commande_panier: { Args: { p_items: { article_id: string; quantite: number; personnalisation?: string }[]; p_client: { prenom: string; nom: string; telephone: string; email: string; adresse: string } }; Returns: string };
      commander_article: { Args: { p_article: string; p_adresse: string }; Returns: string };
    };
    Enums: {
      user_role: UserRole;
      categorie_tapis: CategorieTapis;
      type_option: TypeOption;
      statut_devis: StatutDevis;
      statut_commande: StatutCommande;
    };
    CompositeTypes: Record<string, never>;
  };
}
