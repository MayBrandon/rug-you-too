-- Rug You Too : base complète. À coller UNE FOIS dans Supabase > SQL Editor > Run

-- ===== migrations/0001_init.sql =====
-- ============================================================================
-- 0001_init.sql — Profils utilisateurs + rôles
-- ============================================================================

create type public.user_role as enum ('client', 'admin');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'client',
  nom_complet text,
  telephone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Un profil est créé automatiquement à l'inscription (trigger sur auth.users).
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, nom_complet)
  values (new.id, new.raw_user_meta_data ->> 'nom_complet');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;

create policy "Un utilisateur voit son propre profil"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Un utilisateur modifie son propre profil"
  on public.profiles for update
  using (auth.uid() = id);

-- Petite fonction utilitaire réutilisée dans les policies des autres tables.
-- SECURITY DEFINER + appartenance au rôle propriétaire (postgres, qui a
-- BYPASSRLS) : la requête interne à la fonction ne redéclenche PAS la RLS
-- sur profiles. Indispensable ici : une policy qui interrogerait `profiles`
-- directement (sans passer par cette fonction) provoquerait une récursion
-- infinie, puisque cette requête interne redéclenche la policy elle-même.
create function public.is_admin()
returns boolean
language sql
security definer set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

create policy "Les admins voient tous les profils"
  on public.profiles for select
  using (public.is_admin());

-- Trigger générique pour maintenir updated_at, réutilisé par les tables suivantes.
create function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ===== migrations/0002_produits.sql =====
-- ============================================================================
-- 0002_produits.sql — Catalogue : univers, options de configuration
-- ============================================================================

create type public.categorie_tapis as enum ('voiture', 'sol', 'mur', 'bureau');

create table public.produits (
  id uuid primary key default gen_random_uuid(),
  categorie public.categorie_tapis not null,
  nom text not null,
  slug text not null unique,
  description text,
  image_url text,
  prix_base numeric(10, 2), -- prix indicatif affiché ; le prix réel est fixé au devis
  actif boolean not null default true,
  ordre integer not null default 0,
  created_at timestamptz not null default now()
);

-- Options de configuration disponibles par catégorie (taille, forme, couleur, matière).
-- Modélisées en table plutôt qu'en enum figé : Brandon doit pouvoir ajouter une
-- matière ou une couleur depuis l'admin sans migration.
create type public.type_option as enum ('taille', 'forme', 'couleur', 'matiere');

create table public.options_configuration (
  id uuid primary key default gen_random_uuid(),
  categorie public.categorie_tapis not null,
  type public.type_option not null,
  label text not null,
  valeur text not null, -- ex: code hex pour une couleur, dimensions pour une taille
  supplement_prix numeric(10, 2) not null default 0,
  actif boolean not null default true,
  ordre integer not null default 0
);

alter table public.produits enable row level security;
alter table public.options_configuration enable row level security;

create policy "Le catalogue actif est public en lecture"
  on public.produits for select
  using (actif = true or public.is_admin());

create policy "Les options actives sont publiques en lecture"
  on public.options_configuration for select
  using (actif = true or public.is_admin());

create policy "Seuls les admins gèrent le catalogue"
  on public.produits for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Seuls les admins gèrent les options"
  on public.options_configuration for all
  using (public.is_admin())
  with check (public.is_admin());

-- ===== migrations/0003_demandes_devis.sql =====
-- ============================================================================
-- 0003_demandes_devis.sql — Cœur du parcours : demande -> devis -> validation
-- ============================================================================

create type public.statut_devis as enum (
  'nouvelle',        -- client vient d'envoyer sa demande
  'en_etude',        -- Brandon l'a prise en charge
  'devis_envoye',    -- prix + délai proposés au client
  'accepte',         -- client a accepté -> une commande est créée
  'refuse',          -- client a refusé
  'expire'           -- pas de réponse dans le délai
);

create table public.demandes_devis (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles (id) on delete cascade,
  categorie public.categorie_tapis not null,
  produit_id uuid references public.produits (id),

  -- Choix du configurateur, stockés en JSON pour rester flexibles
  -- (ex: { "taille": "180x120", "forme": "rectangle", "couleur": "Terracotta", "matiere": "Velours" })
  configuration jsonb not null default '{}'::jsonb,

  -- Personnalisation sur-mesure (logo/motif/photo envoyés par le client)
  fichiers_urls text[] not null default '{}',
  message_client text,

  statut public.statut_devis not null default 'nouvelle',
  prix_propose numeric(10, 2),
  delai_estime_jours integer,
  note_admin text, -- usage interne, jamais exposé au client

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index demandes_devis_client_id_idx on public.demandes_devis (client_id);
create index demandes_devis_statut_idx on public.demandes_devis (statut);

alter table public.demandes_devis enable row level security;

create policy "Un client voit ses propres demandes"
  on public.demandes_devis for select
  using (auth.uid() = client_id or public.is_admin());

create policy "Un client crée ses propres demandes"
  on public.demandes_devis for insert
  with check (auth.uid() = client_id);

create policy "Un client accepte/refuse son devis, un admin gère tout"
  on public.demandes_devis for update
  using (auth.uid() = client_id or public.is_admin())
  with check (auth.uid() = client_id or public.is_admin());
  -- NB: la restriction "un client ne peut modifier que le champ statut,
  -- et seulement vers accepte/refuse, et seulement si statut = devis_envoye"
  -- se fait via une fonction dédiée (RPC) plutôt qu'en RLS pure — voir
  -- 0006 (à venir) : public.repondre_au_devis(demande_id, reponse).

create trigger set_updated_at
  before update on public.demandes_devis
  for each row execute procedure public.set_updated_at();

-- ===== migrations/0004_commandes.sql =====
-- ============================================================================
-- 0004_commandes.sql — Commande créée quand un devis est accepté et payé
-- ============================================================================

create type public.statut_commande as enum (
  'en_attente_paiement',
  'payee',
  'en_production',
  'expediee',
  'livree',
  'annulee'
);

create table public.commandes (
  id uuid primary key default gen_random_uuid(),
  demande_devis_id uuid not null unique references public.demandes_devis (id),
  client_id uuid not null references public.profiles (id),

  prix_final numeric(10, 2) not null,
  statut public.statut_commande not null default 'en_attente_paiement',

  stripe_payment_link_id text,
  stripe_payment_link_url text,
  stripe_checkout_session_id text,
  payee_le timestamptz,

  numero_suivi text,
  transporteur text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index commandes_client_id_idx on public.commandes (client_id);
create index commandes_statut_idx on public.commandes (statut);

alter table public.commandes enable row level security;

create policy "Un client voit ses propres commandes"
  on public.commandes for select
  using (auth.uid() = client_id or public.is_admin());

create policy "Seul le serveur (service_role) ou un admin créent une commande"
  on public.commandes for insert
  with check (public.is_admin());
  -- En pratique la création se fait surtout via la route API qui utilise
  -- le client admin (service_role, voir src/lib/supabase/admin.ts) après
  -- confirmation du paiement Stripe — cette policy couvre le cas où un
  -- admin la crée manuellement depuis le back-office.

create policy "Seuls les admins mettent à jour une commande"
  on public.commandes for update
  using (public.is_admin())
  with check (public.is_admin());

create trigger set_updated_at
  before update on public.commandes
  for each row execute procedure public.set_updated_at();

-- ===== migrations/0005_storage.sql =====
-- ============================================================================
-- 0005_storage.sql — Bucket pour les fichiers de personnalisation (logo/photo)
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('devis-uploads', 'devis-uploads', false)
on conflict (id) do nothing;

-- Convention de chemin : devis-uploads/{client_id}/{demande_id}/{fichier}
-- Un client ne peut lire/écrire que dans son propre dossier ; les admins voient tout.

create policy "Un client upload dans son propre dossier"
  on storage.objects for insert
  with check (
    bucket_id = 'devis-uploads'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Un client lit ses propres fichiers, un admin lit tout"
  on storage.objects for select
  using (
    bucket_id = 'devis-uploads'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

create policy "Un client supprime ses propres fichiers, un admin tout"
  on storage.objects for delete
  using (
    bucket_id = 'devis-uploads'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

-- ===== migrations/0006_boutique_paiement.sql =====
-- ============================================================================
-- 0006_boutique_paiement.sql
-- Boutique d articles (tapis prêts à vendre) + commandes
-- ============================================================================

-- --- Articles -------------------------------------------------------------
create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  slug text not null unique,
  description text,
  prix numeric(10, 2) not null check (prix >= 0),
  categorie public.categorie_tapis,
  images text[] not null default '{}',
  actif boolean not null default true,
  ordre integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.articles enable row level security;

drop policy if exists "Tout le monde voit les articles actifs" on public.articles;
create policy "Tout le monde voit les articles actifs"
  on public.articles for select
  using (actif or public.is_admin());

drop policy if exists "Seuls les admins gèrent les articles" on public.articles;
create policy "Seuls les admins gèrent les articles"
  on public.articles for all
  using (public.is_admin())
  with check (public.is_admin());

drop trigger if exists set_updated_at on public.articles;
create trigger set_updated_at
  before update on public.articles
  for each row execute procedure public.set_updated_at();

-- --- Bucket public pour les photos d'articles -------------------------------
insert into storage.buckets (id, name, public)
values ('articles', 'articles', true)
on conflict (id) do nothing;

drop policy if exists "Photos d'articles visibles par tous" on storage.objects;
create policy "Photos d'articles visibles par tous"
  on storage.objects for select
  using (bucket_id = 'articles');

drop policy if exists "Admins ajoutent des photos d'articles" on storage.objects;
create policy "Admins ajoutent des photos d'articles"
  on storage.objects for insert
  with check (bucket_id = 'articles' and public.is_admin());

drop policy if exists "Admins modifient les photos d'articles" on storage.objects;
create policy "Admins modifient les photos d'articles"
  on storage.objects for update
  using (bucket_id = 'articles' and public.is_admin());

drop policy if exists "Admins suppriment les photos d'articles" on storage.objects;
create policy "Admins suppriment les photos d'articles"
  on storage.objects for delete
  using (bucket_id = 'articles' and public.is_admin());

-- --- Commandes : article, lien de paiement SumUp, adresse -------------------
alter table public.commandes alter column demande_devis_id drop not null;
alter table public.commandes add column if not exists article_id uuid references public.articles (id);
alter table public.commandes add column if not exists adresse_livraison text;

-- --- Le client accepte un devis : la commande se crée côté base --------------
create or replace function public.accepter_devis(p_demande uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_demande public.demandes_devis;
  v_commande uuid;
begin
  select * into v_demande from public.demandes_devis
  where id = p_demande and client_id = auth.uid();

  if not found then
    raise exception 'Demande introuvable';
  end if;
  if v_demande.statut <> 'devis_envoye' or v_demande.prix_propose is null then
    raise exception 'Ce devis n''est pas en attente de réponse';
  end if;

  update public.demandes_devis set statut = 'accepte' where id = p_demande;

  insert into public.commandes (demande_devis_id, client_id, prix_final)
  values (p_demande, v_demande.client_id, v_demande.prix_propose)
  on conflict (demande_devis_id) do nothing
  returning id into v_commande;

  return v_commande;
end;
$$;

revoke all on function public.accepter_devis(uuid) from public;
grant execute on function public.accepter_devis(uuid) to authenticated;

-- --- Le client commande un article de la boutique ---------------------------
create or replace function public.commander_article(p_article uuid, p_adresse text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_article public.articles;
  v_commande uuid;
begin
  if auth.uid() is null then
    raise exception 'Non authentifié';
  end if;

  select * into v_article from public.articles where id = p_article and actif;
  if not found then
    raise exception 'Article indisponible';
  end if;

  insert into public.commandes (client_id, article_id, prix_final, adresse_livraison)
  values (auth.uid(), v_article.id, v_article.prix, nullif(trim(p_adresse), ''))
  returning id into v_commande;

  return v_commande;
end;
$$;

revoke all on function public.commander_article(uuid, text) from public;
grant execute on function public.commander_article(uuid, text) to authenticated;

-- ===== update_catalogue_tuftage.sql =====
-- ============================================================================
-- update_catalogue_tuftage.sql
--
-- Remet à plat le catalogue (produits + options) pour coller au nouveau
-- modèle de prix "tufté main" (voir src/lib/catalogue.ts) : laine à 2,50€/
-- pelote de 100g, cadre de référence 90x90cm à 10€, main d'œuvre à 25€/h
-- (~6h pour ce même cadre) -> environ 219,14 €/m².
--
-- Sans danger à exécuter même si tu as déjà lancé l'ancien seed.sql : ce
-- script vide d'abord les tables puis réinsère un catalogue propre. Comme le
-- configurateur ne garde que la taille/forme/couleur (la matière disparaît,
-- le tuftage étant toujours en laine), les anciennes lignes "matiere" sont
-- supprimées.
--
-- Les tailles de sol/mur/bureau sont écrites "L x H cm" : le prix se calcule
-- alors automatiquement à partir de la surface réelle. Les tailles de
-- voiture restent descriptives (un jeu de tapis ne se mesure pas en cm²) et
-- utilisent un prix de base + supplément, comme avant. Ce sont des tailles
-- indicatives — à corriger depuis /admin/produits dès que tu as tes
-- vraies dimensions.
-- ============================================================================

delete from public.options_configuration
where categorie in ('voiture', 'sol', 'mur', 'bureau');

delete from public.produits
where categorie in ('voiture', 'sol', 'mur', 'bureau');

-- --- Produits (prix "à partir de", basé sur la plus petite taille) ---------

insert into public.produits (categorie, nom, slug, prix_base, actif, ordre) values
  ('voiture', 'Tapis Voiture — Base', 'tapis-voiture-base', 110, true, 0),
  ('sol',     'Tapis Sol — Base',     'tapis-sol-base',      118.34, true, 0),
  ('mur',     'Tapis Mur — Base',     'tapis-mur-base',       78.89, true, 0),
  ('bureau',  'Tapis Bureau — Base',  'tapis-bureau-base',    52.59, true, 0);

-- --- Tailles ----------------------------------------------------------------
-- Voiture : pas de dimensions en cm² exploitables -> prix de base + supplément.
insert into public.options_configuration (categorie, type, label, valeur, supplement_prix, ordre) values
  ('voiture', 'taille', '2 tapis avant', '', 0, 0),
  ('voiture', 'taille', 'Jeu complet (4 tapis)', '', 110, 1),
  ('voiture', 'taille', '+ tapis de coffre', '', 65, 2);

-- Sol/Mur/Bureau : dimensions en cm -> prix calculé au m² (~219,14 €/m²).
insert into public.options_configuration (categorie, type, label, valeur, supplement_prix, ordre) values
  ('sol', 'taille', '90 x 60 cm', '90x60', 0, 0),
  ('sol', 'taille', '120 x 80 cm', '120x80', 0, 1),
  ('sol', 'taille', '150 x 100 cm', '150x100', 0, 2),
  ('sol', 'taille', '200 x 140 cm', '200x140', 0, 3),
  ('mur', 'taille', '60 x 60 cm', '60x60', 0, 0),
  ('mur', 'taille', '90 x 90 cm', '90x90', 0, 1),
  ('mur', 'taille', '120 x 90 cm', '120x90', 0, 2),
  ('bureau', 'taille', '60 x 40 cm', '60x40', 0, 0),
  ('bureau', 'taille', '80 x 50 cm', '80x50', 0, 1),
  ('bureau', 'taille', '100 x 60 cm', '100x60', 0, 2);

-- --- Formes (supplément forfaitaire : perte de laine à la découpe) ----------
insert into public.options_configuration (categorie, type, label, valeur, supplement_prix, ordre)
select c.categorie, 'forme', v.label, '', v.supplement, v.ordre
from (values ('voiture'::categorie_tapis), ('sol'::categorie_tapis), ('mur'::categorie_tapis), ('bureau'::categorie_tapis)) as c(categorie)
cross join (values
  ('Rectangle', 0, 0),
  ('Rond', 15, 1),
  ('Découpe sur mesure', 30, 2)
) as v(label, supplement, ordre);

-- --- Couleurs (choix multiples possibles dans le configurateur) ------------
-- Large palette de laine, du neutre au vif. Suppléments : 0€ pour les teintes
-- courantes, 3-5€ pour les teintes plus rares/plus difficiles à doser, 8€
-- pour les dorés/argentés, 10€ pour une couleur personnalisée sur mesure.
insert into public.options_configuration (categorie, type, label, valeur, supplement_prix, ordre)
select c.categorie, 'couleur', v.label, v.valeur, v.supplement, v.ordre
from (values ('voiture'::categorie_tapis), ('sol'::categorie_tapis), ('mur'::categorie_tapis), ('bureau'::categorie_tapis)) as c(categorie)
cross join (values
  ('Noir', '#151316', 0, 0),
  ('Blanc cassé', '#F0EAE0', 0, 1),
  ('Gris chiné', '#8A8478', 0, 2),
  ('Gris anthracite', '#3A3B3C', 0, 3),
  ('Beige sable', '#D8C4A0', 0, 4),
  ('Camel', '#C69B6D', 0, 5),
  ('Marron chocolat', '#4A2C20', 0, 6),
  ('Terracotta', '#C1583B', 0, 7),
  ('Bordeaux', '#6E1F2A', 0, 8),
  ('Rouge coquelicot', '#D62828', 3, 9),
  ('Rose poudré', '#F4C2C2', 3, 10),
  ('Rose fuchsia', '#FF3D9A', 5, 11),
  ('Orange brûlé', '#D2691E', 3, 12),
  ('Jaune moutarde', '#D8A93B', 3, 13),
  ('Vert olive', '#6B7A3A', 0, 14),
  ('Vert sapin', '#2F4F3E', 0, 15),
  ('Vert menthe', '#A8E6C9', 3, 16),
  ('Turquoise', '#2DE0C4', 5, 17),
  ('Bleu ciel', '#7EC8E3', 3, 18),
  ('Bleu marine', '#1B2A4A', 0, 19),
  ('Lavande', '#C7A8E0', 3, 20),
  ('Violet prune', '#5B2A5E', 5, 21),
  ('Argenté', '#C4C4C4', 5, 22),
  ('Doré', '#D4AF37', 8, 23),
  ('Couleur personnalisée', '#7A3DFF', 10, 24)
) as v(label, valeur, supplement, ordre);
