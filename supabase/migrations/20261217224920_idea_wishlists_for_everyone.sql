-- Le vestiaire des idées s'ouvre à tous les comptes actifs.
-- Chacun ne voit que son onze ; les dirigeants voient ceux qui sont envoyés.
alter policy "choix créés par les dirigeants" on public.idea_wishlists
  with check (profile_id = (select auth.uid()) and (select app_private.current_app_role()) is not null);
alter policy "choix créés par les dirigeants" on public.idea_wishlists rename to "choix créés par chaque compte actif";
alter policy "choix modifiés par leur auteur" on public.idea_wishlists
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()) and (select app_private.current_app_role()) is not null);
comment on table public.idea_wishlists is 'Idées retenues par chaque membre pour la suite de l''app. Lues par leur auteur, et par les dirigeants une fois envoyées.';
