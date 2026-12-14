-- Articles : promo (ancien prix barré) et statut vendu
alter table public.articles add column if not exists prix_barre numeric(10,2) check (prix_barre is null or prix_barre >= 0);
alter table public.articles add column if not exists vendu boolean not null default false;
