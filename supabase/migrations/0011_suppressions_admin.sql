-- ============================================================================
-- 0011_suppressions_admin.sql — L'admin peut supprimer demandes et commandes
-- ============================================================================

drop policy if exists "Seuls les admins suppriment une demande" on public.demandes_devis;
create policy "Seuls les admins suppriment une demande"
  on public.demandes_devis for delete
  using (public.is_admin());

drop policy if exists "Seuls les admins suppriment une commande" on public.commandes;
create policy "Seuls les admins suppriment une commande"
  on public.commandes for delete
  using (public.is_admin());

-- Supprimer une demande supprime aussi sa commande.
alter table public.commandes drop constraint if exists commandes_demande_devis_id_fkey;
alter table public.commandes
  add constraint commandes_demande_devis_id_fkey
  foreign key (demande_devis_id) references public.demandes_devis (id) on delete cascade;
