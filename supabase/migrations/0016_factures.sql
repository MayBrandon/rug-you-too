-- ============================================================================
-- 0016_factures.sql — Numérotation des factures (continue, sans trou)
-- ============================================================================

create sequence if not exists public.facture_seq;
alter table public.commandes add column if not exists numero_facture text unique;
alter table public.commandes add column if not exists facture_le date;

-- Renvoie les données d'une facture (lien secret = id de la commande).
-- Le numéro est attribué à la première lecture d'une commande réglée.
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
    'adresse', c.adresse_livraison
  );
end;
$$;

revoke all on function public.lire_facture(uuid) from public;
grant execute on function public.lire_facture(uuid) to anon, authenticated;
