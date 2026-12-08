-- Classements des championnats (repris de l'API FFF), un par équipe du club
create table public.standings (
  team_id bigint primary key references public.teams (id) on delete cascade,
  competition text not null,
  poule text,
  matchday smallint,
  standings_date date,
  rows jsonb not null check (jsonb_typeof(rows) = 'array'),
  synced_at timestamptz not null default now()
);

comment on table public.standings is 'Classement de la poule de chaque équipe (données publiques FFF). rows : [{rank, name, points, played, won, drawn, lost, forfeits, gf, ga, diff, penalty, isClub, withdrawn}].';

alter table public.standings enable row level security;
revoke all on public.standings from anon, authenticated;
grant select on public.standings to anon, authenticated;
grant insert, update, delete on public.standings to authenticated;

create policy "classements lisibles par tous"
  on public.standings for select to anon, authenticated
  using (true);
create policy "classements créés par les dirigeants"
  on public.standings for insert to authenticated
  with check ((select app_private.is_staff()));
create policy "classements modifiés par les dirigeants"
  on public.standings for update to authenticated
  using ((select app_private.is_staff()))
  with check ((select app_private.is_staff()));
create policy "classements supprimés par les dirigeants"
  on public.standings for delete to authenticated
  using ((select app_private.is_staff()));
