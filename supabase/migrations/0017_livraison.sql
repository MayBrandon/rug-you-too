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
