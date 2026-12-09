-- Favoris propres à chaque personne (pour repartir facilement d'une compo d'un match à l'autre)
create table public.lineup_favorites (
  profile_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  lineup_id uuid not null references public.lineups (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (profile_id, lineup_id)
);
create index lineup_favorites_lineup_idx on public.lineup_favorites (lineup_id);
comment on table public.lineup_favorites is 'Compos mises en favori, propres à chaque compte.';

alter table public.lineup_favorites enable row level security;
revoke all on public.lineup_favorites from anon, authenticated;
grant select, insert, delete on public.lineup_favorites to authenticated;

create policy "favoris lus par leur propriétaire" on public.lineup_favorites for select to authenticated
  using (profile_id = (select auth.uid()));
create policy "favori ajouté sur une compo que l'on gère" on public.lineup_favorites for insert to authenticated
  with check (
    profile_id = (select auth.uid())
    and exists (select 1 from public.lineups l where l.id = lineup_id and app_private.can_manage_team(l.team_id))
  );
create policy "favori retiré par son propriétaire" on public.lineup_favorites for delete to authenticated
  using (profile_id = (select auth.uid()));

comment on column public.lineups.is_favorite is 'Inutilisé : les favoris sont propres à chaque compte (table lineup_favorites).';
