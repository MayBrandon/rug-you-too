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
