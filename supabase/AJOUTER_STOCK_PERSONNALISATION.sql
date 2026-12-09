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
