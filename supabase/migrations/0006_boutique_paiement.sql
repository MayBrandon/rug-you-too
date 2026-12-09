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
