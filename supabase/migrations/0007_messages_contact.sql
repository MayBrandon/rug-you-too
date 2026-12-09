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
