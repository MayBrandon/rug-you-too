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
