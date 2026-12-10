-- MISE A JOUR COMPLETE : à coller dans Supabase > SQL Editor > Run.
-- Sans danger même si une partie est déjà installée (ne touche pas à ton catalogue).

-- ===== 0006_boutique_paiement =====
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

-- ===== 0007_messages_contact =====
-- ============================================================================
-- 0007_messages_contact.sql — Formulaire de contact du site
-- ============================================================================

create table if not exists public.messages_contact (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  email text not null,
  telephone text,
  sujet text,
  message text not null,
  traite boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.messages_contact enable row level security;

drop policy if exists "Tout le monde peut envoyer un message" on public.messages_contact;
create policy "Tout le monde peut envoyer un message"
  on public.messages_contact for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Seuls les admins lisent les messages" on public.messages_contact;
create policy "Seuls les admins lisent les messages"
  on public.messages_contact for select
  using (public.is_admin());

drop policy if exists "Seuls les admins modifient les messages" on public.messages_contact;
create policy "Seuls les admins modifient les messages"
  on public.messages_contact for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Seuls les admins suppriment les messages" on public.messages_contact;
create policy "Seuls les admins suppriment les messages"
  on public.messages_contact for delete
  using (public.is_admin());

-- ===== 0008_reglages_ambiance =====
-- ============================================================================
-- 0008_reglages_ambiance.sql — Réglages du site (ambiance saisonnière)
-- ============================================================================

create table if not exists public.reglages (
  cle text primary key,
  valeur text not null,
  updated_at timestamptz not null default now()
);

alter table public.reglages enable row level security;

drop policy if exists "Tout le monde lit les réglages" on public.reglages;
create policy "Tout le monde lit les réglages"
  on public.reglages for select
  using (true);

drop policy if exists "Seuls les admins écrivent les réglages" on public.reglages;
create policy "Seuls les admins écrivent les réglages"
  on public.reglages for all
  using (public.is_admin())
  with check (public.is_admin());

insert into public.reglages (cle, valeur) values ('ambiance', 'aucune')
on conflict (cle) do nothing;

-- ===== 0009_images_contact =====
-- ============================================================================
-- 0009_images_contact.sql — Images jointes au formulaire de contact
-- (à lancer APRÈS 0007_messages_contact.sql)
-- ============================================================================

alter table public.messages_contact add column if not exists fichiers text[] not null default '{}';

-- Bucket privé : images uniquement, 10 Mo maximum par fichier.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('contact-uploads', 'contact-uploads', false, 10485760, array['image/jpeg','image/png','image/webp','image/gif','image/heic','image/heif'])
on conflict (id) do update
  set file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Tout le monde peut joindre une image au contact" on storage.objects;
create policy "Tout le monde peut joindre une image au contact"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'contact-uploads' and (storage.foldername(name))[1] = 'contact');

drop policy if exists "Les admins lisent les images du contact" on storage.objects;
create policy "Les admins lisent les images du contact"
  on storage.objects for select
  using (bucket_id = 'contact-uploads' and public.is_admin());

drop policy if exists "Les admins suppriment les images du contact" on storage.objects;
create policy "Les admins suppriment les images du contact"
  on storage.objects for delete
  using (bucket_id = 'contact-uploads' and public.is_admin());

-- ===== 0010_articles_categories =====
-- ============================================================================
-- 0010_articles_categories.sql — Un article peut appartenir à plusieurs catégories
-- ============================================================================

alter table public.articles
  add column if not exists categories public.categorie_tapis[] not null default '{}';

update public.articles
set categories = array[categorie]
where categorie is not null and categories = '{}';

-- ===== 0011_suppressions_admin =====
-- ============================================================================
-- 0011_suppressions_admin.sql — L'admin peut supprimer demandes et commandes
-- ============================================================================

drop policy if exists "Seuls les admins suppriment une demande" on public.demandes_devis;
create policy "Seuls les admins suppriment une demande"
  on public.demandes_devis for delete
  using (public.is_admin());

drop policy if exists "Seuls les admins suppriment une commande" on public.commandes;
create policy "Seuls les admins suppriment une commande"
  on public.commandes for delete
  using (public.is_admin());

-- Supprimer une demande supprime aussi sa commande.
alter table public.commandes drop constraint if exists commandes_demande_devis_id_fkey;
alter table public.commandes
  add constraint commandes_demande_devis_id_fkey
  foreign key (demande_devis_id) references public.demandes_devis (id) on delete cascade;

-- ===== 0012_panier_paiement =====
-- ============================================================================
-- 0012_panier_paiement.sql — Panier (plusieurs articles par commande) + SumUp
-- ============================================================================

alter table public.commandes add column if not exists lignes jsonb not null default '[]';
alter table public.commandes add column if not exists sumup_checkout_id text;
alter table public.commandes add column if not exists sumup_checkout_url text;

-- Crée une commande depuis le panier. Les prix sont relus en base : ceux
-- envoyés par le navigateur ne comptent jamais.
create or replace function public.creer_commande_panier(p_items jsonb, p_adresse text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total numeric := 0;
  v_lignes jsonb := '[]'::jsonb;
  v_item jsonb;
  v_article public.articles;
  v_qte integer;
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Non authentifié';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Panier vide';
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_article from public.articles
    where id = (v_item->>'article_id')::uuid and actif;
    if not found then
      raise exception 'Un article du panier n''est plus disponible';
    end if;
    v_qte := greatest(1, least(20, coalesce((v_item->>'quantite')::integer, 1)));
    v_total := v_total + v_article.prix * v_qte;
    v_lignes := v_lignes || jsonb_build_array(jsonb_build_object(
      'article_id', v_article.id, 'nom', v_article.nom, 'prix', v_article.prix, 'quantite', v_qte
    ));
  end loop;

  insert into public.commandes (client_id, prix_final, adresse_livraison, lignes)
  values (auth.uid(), v_total, nullif(trim(p_adresse), ''), v_lignes)
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.creer_commande_panier(jsonb, text) from public;
grant execute on function public.creer_commande_panier(jsonb, text) to authenticated;

-- ===== 0013_articles_stock_perso =====
-- ============================================================================
-- 0013_articles_stock_perso.sql — Articles : personnalisable, stock, note de rupture
-- ============================================================================

alter table public.articles add column if not exists personnalisable boolean not null default false;
-- stock : vide (null) = pas de limite ; un nombre = quantité disponible (0 = épuisé)
alter table public.articles add column if not exists stock integer check (stock is null or stock >= 0);
alter table public.articles add column if not exists note_rupture text;

-- Commande depuis le panier : vérifie et décompte le stock, garde la personnalisation.
create or replace function public.creer_commande_panier(p_items jsonb, p_adresse text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total numeric := 0;
  v_lignes jsonb := '[]'::jsonb;
  v_item jsonb;
  v_article public.articles;
  v_qte integer;
  v_perso text;
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Non authentifié';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Panier vide';
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_article from public.articles
    where id = (v_item->>'article_id')::uuid and actif
    for update;
    if not found then
      raise exception 'Un article du panier n''est plus disponible';
    end if;

    v_qte := greatest(1, least(20, coalesce((v_item->>'quantite')::integer, 1)));

    if v_article.stock is not null then
      if v_article.stock < v_qte then
        raise exception '« % » : il n''en reste que % en stock', v_article.nom, v_article.stock;
      end if;
      update public.articles set stock = stock - v_qte where id = v_article.id;
    end if;

    v_perso := case when v_article.personnalisable then nullif(left(trim(coalesce(v_item->>'personnalisation', '')), 1000), '') else null end;

    v_total := v_total + v_article.prix * v_qte;
    v_lignes := v_lignes || jsonb_build_array(jsonb_build_object(
      'article_id', v_article.id, 'nom', v_article.nom, 'prix', v_article.prix,
      'quantite', v_qte, 'personnalisation', v_perso
    ));
  end loop;

  insert into public.commandes (client_id, prix_final, adresse_livraison, lignes)
  values (auth.uid(), v_total, nullif(trim(p_adresse), ''), v_lignes)
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.creer_commande_panier(jsonb, text) from public;
grant execute on function public.creer_commande_panier(jsonb, text) to authenticated;

-- ===== 0014_commande_client =====
-- ============================================================================
-- 0014_commande_client.sql — Coordonnées du client saisies à la commande
-- ============================================================================

alter table public.commandes add column if not exists client_prenom text;
alter table public.commandes add column if not exists client_nom text;
alter table public.commandes add column if not exists client_telephone text;
alter table public.commandes add column if not exists client_email text;

drop function if exists public.creer_commande_panier(jsonb, text);

-- p_client : {"prenom","nom","telephone","email","adresse"}
create or replace function public.creer_commande_panier(p_items jsonb, p_client jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total numeric := 0;
  v_lignes jsonb := '[]'::jsonb;
  v_item jsonb;
  v_article public.articles;
  v_qte integer;
  v_perso text;
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Non authentifié';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Panier vide';
  end if;
  if nullif(trim(coalesce(p_client->>'prenom', '')), '') is null
     or nullif(trim(coalesce(p_client->>'nom', '')), '') is null
     or nullif(trim(coalesce(p_client->>'telephone', '')), '') is null
     or nullif(trim(coalesce(p_client->>'email', '')), '') is null
     or nullif(trim(coalesce(p_client->>'adresse', '')), '') is null then
    raise exception 'Merci de remplir toutes les coordonnées';
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_article from public.articles
    where id = (v_item->>'article_id')::uuid and actif
    for update;
    if not found then
      raise exception 'Un article du panier n''est plus disponible';
    end if;

    v_qte := greatest(1, least(20, coalesce((v_item->>'quantite')::integer, 1)));

    if v_article.stock is not null then
      if v_article.stock < v_qte then
        raise exception '« % » : il n''en reste que % en stock', v_article.nom, v_article.stock;
      end if;
      update public.articles set stock = stock - v_qte where id = v_article.id;
    end if;

    v_perso := case when v_article.personnalisable then nullif(left(trim(coalesce(v_item->>'personnalisation', '')), 1000), '') else null end;

    v_total := v_total + v_article.prix * v_qte;
    v_lignes := v_lignes || jsonb_build_array(jsonb_build_object(
      'article_id', v_article.id, 'nom', v_article.nom, 'prix', v_article.prix,
      'quantite', v_qte, 'personnalisation', v_perso
    ));
  end loop;

  insert into public.commandes (
    client_id, prix_final, lignes, adresse_livraison,
    client_prenom, client_nom, client_telephone, client_email
  )
  values (
    auth.uid(), v_total, v_lignes, left(trim(p_client->>'adresse'), 500),
    left(trim(p_client->>'prenom'), 100), left(trim(p_client->>'nom'), 100),
    left(trim(p_client->>'telephone'), 30), left(trim(p_client->>'email'), 200)
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.creer_commande_panier(jsonb, jsonb) from public;
grant execute on function public.creer_commande_panier(jsonb, jsonb) to authenticated;


-- ============================================================================
-- 0015_sans_compte.sql — Plus besoin de compte client : devis, commande et
-- paiement fonctionnent sans connexion (le compte reste réservé à l'admin).
-- ============================================================================

alter table public.demandes_devis alter column client_id drop not null;
alter table public.demandes_devis add column if not exists client_prenom text;
alter table public.demandes_devis add column if not exists client_nom text;
alter table public.demandes_devis add column if not exists client_email text;
alter table public.demandes_devis add column if not exists client_telephone text;
alter table public.commandes alter column client_id drop not null;

-- --- Fichiers de devis déposés sans compte (dossier "invites/") --------------
update storage.buckets
set file_size_limit = 26214400,
    allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','image/heic','image/heif','application/pdf']
where id = 'devis-uploads';

drop policy if exists "Invités déposent des fichiers de devis" on storage.objects;
create policy "Invités déposent des fichiers de devis"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'devis-uploads' and (storage.foldername(name))[1] = 'invites');

-- --- Créer une demande de devis (sans compte) --------------------------------
create or replace function public.creer_demande_devis(p_data jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_fichiers text[];
begin
  if nullif(trim(coalesce(p_data->>'prenom', '')), '') is null
     or nullif(trim(coalesce(p_data->>'nom', '')), '') is null
     or nullif(trim(coalesce(p_data->>'email', '')), '') is null
     or nullif(trim(coalesce(p_data->>'telephone', '')), '') is null then
    raise exception 'Merci de remplir tes coordonnées';
  end if;

  select coalesce(array_agg(f), '{}') into v_fichiers
  from jsonb_array_elements_text(coalesce(p_data->'fichiers', '[]'::jsonb)) as f
  where f like 'invites/%';
  if array_length(v_fichiers, 1) > 5 then
    raise exception '5 fichiers maximum';
  end if;

  insert into public.demandes_devis (
    client_id, categorie, configuration, fichiers_urls, message_client,
    client_prenom, client_nom, client_email, client_telephone
  )
  values (
    auth.uid(),
    (p_data->>'categorie')::public.categorie_tapis,
    coalesce(p_data->'configuration', '{}'::jsonb),
    v_fichiers,
    left(coalesce(p_data->>'message', ''), 1000),
    left(trim(p_data->>'prenom'), 100), left(trim(p_data->>'nom'), 100),
    left(trim(p_data->>'email'), 200), left(trim(p_data->>'telephone'), 30)
  )
  returning id into v_id;

  return v_id;
end;
$$;

-- --- Lire un devis avec son lien secret --------------------------------------
create or replace function public.lire_devis(p_id uuid)
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  select jsonb_build_object(
    'id', id, 'categorie', categorie, 'configuration', configuration,
    'message_client', message_client, 'statut', statut,
    'prix_propose', prix_propose, 'delai_estime_jours', delai_estime_jours,
    'client_prenom', client_prenom, 'created_at', created_at
  )
  from public.demandes_devis where id = p_id;
$$;

-- --- Accepter / refuser un devis avec son lien secret -------------------------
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
  select * into v_demande from public.demandes_devis where id = p_demande;
  if not found then
    raise exception 'Demande introuvable';
  end if;
  if v_demande.statut = 'accepte' then
    select id into v_commande from public.commandes where demande_devis_id = p_demande;
    return v_commande;
  end if;
  if v_demande.statut <> 'devis_envoye' or v_demande.prix_propose is null then
    raise exception 'Ce devis n''est pas en attente de réponse';
  end if;

  update public.demandes_devis set statut = 'accepte' where id = p_demande;

  insert into public.commandes (
    demande_devis_id, client_id, prix_final,
    client_prenom, client_nom, client_telephone, client_email
  )
  values (
    p_demande, v_demande.client_id, v_demande.prix_propose,
    v_demande.client_prenom, v_demande.client_nom, v_demande.client_telephone, v_demande.client_email
  )
  on conflict (demande_devis_id) do nothing
  returning id into v_commande;

  return v_commande;
end;
$$;

create or replace function public.refuser_devis(p_demande uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.demandes_devis set statut = 'refuse'
  where id = p_demande and statut = 'devis_envoye';
end;
$$;

-- --- Panier : commande sans compte -------------------------------------------
create or replace function public.creer_commande_panier(p_items jsonb, p_client jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total numeric := 0;
  v_lignes jsonb := '[]'::jsonb;
  v_item jsonb;
  v_article public.articles;
  v_qte integer;
  v_perso text;
  v_id uuid;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Panier vide';
  end if;
  if nullif(trim(coalesce(p_client->>'prenom', '')), '') is null
     or nullif(trim(coalesce(p_client->>'nom', '')), '') is null
     or nullif(trim(coalesce(p_client->>'telephone', '')), '') is null
     or nullif(trim(coalesce(p_client->>'email', '')), '') is null
     or nullif(trim(coalesce(p_client->>'adresse', '')), '') is null then
    raise exception 'Merci de remplir toutes les coordonnées';
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_article from public.articles
    where id = (v_item->>'article_id')::uuid and actif
    for update;
    if not found then
      raise exception 'Un article du panier n''est plus disponible';
    end if;

    v_qte := greatest(1, least(20, coalesce((v_item->>'quantite')::integer, 1)));

    if v_article.stock is not null then
      if v_article.stock < v_qte then
        raise exception '« % » : il n''en reste que % en stock', v_article.nom, v_article.stock;
      end if;
      update public.articles set stock = stock - v_qte where id = v_article.id;
    end if;

    v_perso := case when v_article.personnalisable then nullif(left(trim(coalesce(v_item->>'personnalisation', '')), 1000), '') else null end;

    v_total := v_total + v_article.prix * v_qte;
    v_lignes := v_lignes || jsonb_build_array(jsonb_build_object(
      'article_id', v_article.id, 'nom', v_article.nom, 'prix', v_article.prix,
      'quantite', v_qte, 'personnalisation', v_perso
    ));
  end loop;

  insert into public.commandes (
    client_id, prix_final, lignes, adresse_livraison,
    client_prenom, client_nom, client_telephone, client_email
  )
  values (
    auth.uid(), v_total, v_lignes, left(trim(p_client->>'adresse'), 500),
    left(trim(p_client->>'prenom'), 100), left(trim(p_client->>'nom'), 100),
    left(trim(p_client->>'telephone'), 30), left(trim(p_client->>'email'), 200)
  )
  returning id into v_id;

  return v_id;
end;
$$;


-- --- Lire une commande avec son lien secret (page de paiement) ----------------
create or replace function public.lire_commande(p_id uuid)
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  select jsonb_build_object(
    'id', id, 'prix_final', prix_final, 'statut', statut, 'lignes', lignes,
    'adresse_livraison', adresse_livraison, 'demande_devis_id', demande_devis_id,
    'sumup_checkout_id', sumup_checkout_id
  )
  from public.commandes where id = p_id;
$$;

-- --- Droits : ouverts aux visiteurs (anon) et connectés -----------------------
revoke all on function public.creer_demande_devis(jsonb) from public;
revoke all on function public.lire_devis(uuid) from public;
revoke all on function public.accepter_devis(uuid) from public;
revoke all on function public.refuser_devis(uuid) from public;
revoke all on function public.creer_commande_panier(jsonb, jsonb) from public;
revoke all on function public.lire_commande(uuid) from public;
grant execute on function public.creer_demande_devis(jsonb) to anon, authenticated;
grant execute on function public.lire_devis(uuid) to anon, authenticated;
grant execute on function public.accepter_devis(uuid) to anon, authenticated;
grant execute on function public.refuser_devis(uuid) to anon, authenticated;
grant execute on function public.creer_commande_panier(jsonb, jsonb) to anon, authenticated;
grant execute on function public.lire_commande(uuid) to anon, authenticated;


-- ============================================================================
-- 0016_factures.sql — Numérotation des factures (continue, sans trou)
-- ============================================================================

create sequence if not exists public.facture_seq;
alter table public.commandes add column if not exists numero_facture text unique;
alter table public.commandes add column if not exists facture_le date;

-- Renvoie les données d'une facture (lien secret = id de la commande).
-- Le numéro est attribué à la première lecture d'une commande réglée.
create or replace function public.lire_facture(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  c public.commandes;
  d public.demandes_devis;
begin
  select * into c from public.commandes where id = p_id;
  if not found then
    return null;
  end if;
  if c.statut in ('en_attente_paiement', 'annulee') then
    return jsonb_build_object('erreur', 'non_payee');
  end if;

  if c.numero_facture is null then
    update public.commandes
    set numero_facture = 'F' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.facture_seq')::text, 4, '0'),
        facture_le = current_date
    where id = p_id and numero_facture is null;
    select * into c from public.commandes where id = p_id;
  end if;

  if c.demande_devis_id is not null then
    select * into d from public.demandes_devis where id = c.demande_devis_id;
  end if;

  return jsonb_build_object(
    'numero', c.numero_facture,
    'date', coalesce(c.payee_le::date, c.facture_le),
    'prix_final', c.prix_final,
    'lignes', c.lignes,
    'categorie', d.categorie,
    'configuration', d.configuration,
    'client_prenom', c.client_prenom, 'client_nom', c.client_nom,
    'client_email', c.client_email, 'client_telephone', c.client_telephone,
    'adresse', c.adresse_livraison
  );
end;
$$;

revoke all on function public.lire_facture(uuid) from public;
grant execute on function public.lire_facture(uuid) to anon, authenticated;


-- ============================================================================
-- 0017_livraison.sql — Frais de livraison : offerts dès un montant, sinon selon le poids
-- ============================================================================

alter table public.articles add column if not exists poids_g integer not null default 0;
alter table public.commandes add column if not exists frais_livraison numeric(10, 2) not null default 0;

-- Grille Colissimo : jusqu'à X grammes = Y euros (remplie dans l'admin)
create table if not exists public.tarifs_livraison (
  id uuid primary key default gen_random_uuid(),
  poids_max_g integer not null unique check (poids_max_g > 0),
  prix numeric(10, 2) not null check (prix >= 0)
);
alter table public.tarifs_livraison enable row level security;
drop policy if exists "Tout le monde lit les tarifs de livraison" on public.tarifs_livraison;
create policy "Tout le monde lit les tarifs de livraison" on public.tarifs_livraison for select using (true);
drop policy if exists "Seuls les admins gèrent les tarifs de livraison" on public.tarifs_livraison;
create policy "Seuls les admins gèrent les tarifs de livraison" on public.tarifs_livraison for all
  using (public.is_admin()) with check (public.is_admin());

-- Seuil de livraison offerte (vide = pas de seuil)
insert into public.reglages (cle, valeur) values ('livraison_offerte_des', '')
on conflict (cle) do nothing;

-- Calcule les frais d'un panier : 0 si le montant atteint le seuil, sinon selon le poids
create or replace function public.frais_livraison_calcul(p_items jsonb)
returns numeric
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_total numeric := 0;
  v_poids integer := 0;
  v_seuil numeric;
  v_item jsonb;
  v_article public.articles;
  v_qte integer;
  v_prix numeric;
begin
  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_article from public.articles where id = (v_item->>'article_id')::uuid and actif;
    if found then
      v_qte := greatest(1, least(20, coalesce((v_item->>'quantite')::integer, 1)));
      v_total := v_total + v_article.prix * v_qte;
      v_poids := v_poids + v_article.poids_g * v_qte;
    end if;
  end loop;

  select nullif(trim(valeur), '')::numeric into v_seuil from public.reglages where cle = 'livraison_offerte_des';
  if v_seuil is not null and v_total >= v_seuil then
    return 0;
  end if;

  if not exists (select 1 from public.tarifs_livraison) then
    return 0;
  end if;

  select prix into v_prix from public.tarifs_livraison
  where poids_max_g >= v_poids order by poids_max_g limit 1;
  if v_prix is null then
    raise exception 'Ta commande est trop lourde pour la livraison en ligne, écris-moi via la page contact.';
  end if;
  return v_prix;
end;
$$;

-- Pour afficher les frais dans le panier / la commande
create or replace function public.calculer_livraison(p_items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_seuil text;
begin
  select nullif(trim(valeur), '') into v_seuil from public.reglages where cle = 'livraison_offerte_des';
  return jsonb_build_object('frais', public.frais_livraison_calcul(p_items), 'offerte_des', v_seuil::numeric);
end;
$$;

-- --- Commande avec frais ------------------------------------------------------
create or replace function public.creer_commande_panier(p_items jsonb, p_client jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total numeric := 0;
  v_lignes jsonb := '[]'::jsonb;
  v_item jsonb;
  v_article public.articles;
  v_qte integer;
  v_perso text;
  v_id uuid;
  v_frais numeric := 0;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Panier vide';
  end if;
  if nullif(trim(coalesce(p_client->>'prenom', '')), '') is null
     or nullif(trim(coalesce(p_client->>'nom', '')), '') is null
     or nullif(trim(coalesce(p_client->>'telephone', '')), '') is null
     or nullif(trim(coalesce(p_client->>'email', '')), '') is null
     or nullif(trim(coalesce(p_client->>'adresse', '')), '') is null then
    raise exception 'Merci de remplir toutes les coordonnées';
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_article from public.articles
    where id = (v_item->>'article_id')::uuid and actif
    for update;
    if not found then
      raise exception 'Un article du panier n''est plus disponible';
    end if;

    v_qte := greatest(1, least(20, coalesce((v_item->>'quantite')::integer, 1)));

    if v_article.stock is not null then
      if v_article.stock < v_qte then
        raise exception '« % » : il n''en reste que % en stock', v_article.nom, v_article.stock;
      end if;
      update public.articles set stock = stock - v_qte where id = v_article.id;
    end if;

    v_perso := case when v_article.personnalisable then nullif(left(trim(coalesce(v_item->>'personnalisation', '')), 1000), '') else null end;

    v_total := v_total + v_article.prix * v_qte;
    v_lignes := v_lignes || jsonb_build_array(jsonb_build_object(
      'article_id', v_article.id, 'nom', v_article.nom, 'prix', v_article.prix,
      'quantite', v_qte, 'personnalisation', v_perso
    ));
  end loop;

  v_frais := public.frais_livraison_calcul(p_items);

  insert into public.commandes (
    client_id, prix_final, frais_livraison, lignes, adresse_livraison,
    client_prenom, client_nom, client_telephone, client_email
  )
  values (
    auth.uid(), v_total + v_frais, v_frais, v_lignes, left(trim(p_client->>'adresse'), 500),
    left(trim(p_client->>'prenom'), 100), left(trim(p_client->>'nom'), 100),
    left(trim(p_client->>'telephone'), 30), left(trim(p_client->>'email'), 200)
  )
  returning id into v_id;

  return v_id;
end;
$$;


-- --- Lectures avec frais ------------------------------------------------------
create or replace function public.lire_commande(p_id uuid)
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  select jsonb_build_object(
    'id', id, 'prix_final', prix_final, 'statut', statut, 'lignes', lignes,
    'adresse_livraison', adresse_livraison, 'demande_devis_id', demande_devis_id,
    'sumup_checkout_id', sumup_checkout_id, 'frais_livraison', frais_livraison
  )
  from public.commandes where id = p_id;
$$;


create or replace function public.lire_facture(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  c public.commandes;
  d public.demandes_devis;
begin
  select * into c from public.commandes where id = p_id;
  if not found then
    return null;
  end if;
  if c.statut in ('en_attente_paiement', 'annulee') then
    return jsonb_build_object('erreur', 'non_payee');
  end if;

  if c.numero_facture is null then
    update public.commandes
    set numero_facture = 'F' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.facture_seq')::text, 4, '0'),
        facture_le = current_date
    where id = p_id and numero_facture is null;
    select * into c from public.commandes where id = p_id;
  end if;

  if c.demande_devis_id is not null then
    select * into d from public.demandes_devis where id = c.demande_devis_id;
  end if;

  return jsonb_build_object(
    'numero', c.numero_facture,
    'date', coalesce(c.payee_le::date, c.facture_le),
    'prix_final', c.prix_final,
    'lignes', c.lignes,
    'categorie', d.categorie,
    'configuration', d.configuration,
    'client_prenom', c.client_prenom, 'client_nom', c.client_nom,
    'client_email', c.client_email, 'client_telephone', c.client_telephone,
    'adresse', c.adresse_livraison,
    'frais_livraison', c.frais_livraison
  );
end;
$$;


revoke all on function public.frais_livraison_calcul(jsonb) from public;
revoke all on function public.calculer_livraison(jsonb) from public;
revoke all on function public.creer_commande_panier(jsonb, jsonb) from public;
revoke all on function public.lire_commande(uuid) from public;
revoke all on function public.lire_facture(uuid) from public;
grant execute on function public.calculer_livraison(jsonb) to anon, authenticated;
grant execute on function public.creer_commande_panier(jsonb, jsonb) to anon, authenticated;
grant execute on function public.lire_commande(uuid) to anon, authenticated;
grant execute on function public.lire_facture(uuid) to anon, authenticated;
