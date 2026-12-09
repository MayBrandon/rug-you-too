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
