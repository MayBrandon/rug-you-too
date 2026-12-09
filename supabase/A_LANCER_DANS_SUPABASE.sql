-- ============================================================================
-- A_LANCER_DANS_SUPABASE.sql : à coller UNE FOIS dans Supabase > SQL Editor > Run
-- (boutique d'articles + commandes + catalogue du configurateur)
-- ============================================================================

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
