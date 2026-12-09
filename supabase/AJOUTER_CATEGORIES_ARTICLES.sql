-- ============================================================================
-- 0010_articles_categories.sql — Un article peut appartenir à plusieurs catégories
-- ============================================================================

alter table public.articles
  add column if not exists categories public.categorie_tapis[] not null default '{}';

update public.articles
set categories = array[categorie]
where categorie is not null and categories = '{}';
