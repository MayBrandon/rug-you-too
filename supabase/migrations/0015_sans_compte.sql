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
