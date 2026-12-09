-- =============================================================================
-- Coachs, équipes confiées, compos et effectifs partagés
-- =============================================================================

-- Équipes confiées à un coach (par un dirigeant ou le président)
create table public.team_coaches (
  team_id bigint not null references public.teams (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (team_id, profile_id)
);
create index team_coaches_profile_idx on public.team_coaches (profile_id);
comment on table public.team_coaches is 'Équipes dont un coach gère les compos.';

-- Peut gérer les compos de l'équipe : dirigeants et président (toutes), coach (les siennes)
create function app_private.can_manage_team(p_team bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app_private.is_staff()
      or (app_private.current_app_role() = 'coach'
          and exists (select 1 from public.team_coaches tc
                       where tc.team_id = p_team and tc.profile_id = (select auth.uid())));
$$;
revoke all on function app_private.can_manage_team(bigint) from public;
grant execute on function app_private.can_manage_team(bigint) to authenticated;

alter table public.team_coaches enable row level security;
revoke all on public.team_coaches from anon, authenticated;
grant select, insert, delete on public.team_coaches to authenticated;

create policy "équipes confiées visibles par le coach et les dirigeants"
  on public.team_coaches for select to authenticated
  using (profile_id = (select auth.uid()) or (select app_private.is_staff()));

create policy "équipes confiées par les dirigeants, à un coach"
  on public.team_coaches for insert to authenticated
  with check (
    (select app_private.is_staff())
    and exists (select 1 from public.profiles p where p.id = profile_id and p.role = 'coach')
  );

create policy "équipes retirées par les dirigeants"
  on public.team_coaches for delete to authenticated
  using ((select app_private.is_staff()));

-- -----------------------------------------------------------------------------
-- Rôles : le président change tout ; un dirigeant passe un membre entre
-- supporter, joueur et coach (jamais dirigeant ni président, jamais lui-même)
-- -----------------------------------------------------------------------------
create function public.set_member_role(p_user uuid, p_role public.app_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current public.app_role;
begin
  if not app_private.is_staff() then
    raise exception 'Réservé aux dirigeants' using errcode = '42501';
  end if;
  select p.role into v_current from public.profiles p where p.id = p_user;
  if v_current is null then
    raise exception 'Membre introuvable' using errcode = 'P0002';
  end if;
  if not app_private.is_president() then
    if p_user = (select auth.uid())
       or v_current not in ('supporter', 'joueur', 'coach')
       or p_role not in ('supporter', 'joueur', 'coach') then
      raise exception 'Un dirigeant ne peut attribuer que les rôles supporter, joueur et coach' using errcode = '42501';
    end if;
  end if;

  perform set_config('app.role_change_allowed', 'on', true);
  update public.profiles set role = p_role where id = p_user;
  perform set_config('app.role_change_allowed', 'off', true);

  -- Plus coach : ses équipes lui sont retirées
  if p_role <> 'coach' then
    delete from public.team_coaches tc where tc.profile_id = p_user;
  end if;
end;
$$;
revoke all on function public.set_member_role(uuid, public.app_role) from public, anon;
grant execute on function public.set_member_role(uuid, public.app_role) to authenticated;

-- Invitations : un dirigeant peut aussi inviter des coachs (s'ajoute à la règle existante)
create policy "invitations de coachs par les dirigeants"
  on public.invitations for insert to authenticated
  with check ((select app_private.is_staff()) and role = 'coach');

-- -----------------------------------------------------------------------------
-- Effectif de chaque équipe (noms et numéros : visibles des seuls coachs et dirigeants)
-- -----------------------------------------------------------------------------
create table public.team_rosters (
  team_id bigint primary key references public.teams (id) on delete cascade,
  players jsonb not null default '[]'::jsonb
    check (jsonb_typeof(players) = 'array' and jsonb_array_length(players) <= 80),
  updated_at timestamptz not null default now()
);
comment on table public.team_rosters is 'Effectif d''une équipe pour les compos : [{id, name, number}].';

create trigger team_rosters_updated_at
  before update on public.team_rosters
  for each row execute function public.set_updated_at();

alter table public.team_rosters enable row level security;
revoke all on public.team_rosters from anon, authenticated;
grant select, insert, update, delete on public.team_rosters to authenticated;

create policy "effectif lu par qui gère l'équipe" on public.team_rosters for select to authenticated
  using ((select app_private.can_manage_team(team_id)));
create policy "effectif créé par qui gère l'équipe" on public.team_rosters for insert to authenticated
  with check ((select app_private.can_manage_team(team_id)));
create policy "effectif modifié par qui gère l'équipe" on public.team_rosters for update to authenticated
  using ((select app_private.can_manage_team(team_id)))
  with check ((select app_private.can_manage_team(team_id)));
create policy "effectif supprimé par qui gère l'équipe" on public.team_rosters for delete to authenticated
  using ((select app_private.can_manage_team(team_id)));

-- -----------------------------------------------------------------------------
-- Compos partagées
-- -----------------------------------------------------------------------------
create table public.lineups (
  id uuid primary key default gen_random_uuid(),
  team_id bigint not null references public.teams (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  format smallint not null default 11 check (format in (8, 11)),
  formation text not null check (formation ~ '^[1-6](-[1-6]){1,4}$'),
  slots jsonb not null default '[]'::jsonb check (jsonb_typeof(slots) = 'array' and jsonb_array_length(slots) <= 11),
  bench jsonb not null default '[]'::jsonb check (jsonb_typeof(bench) = 'array' and jsonb_array_length(bench) <= 30),
  captain_id text check (captain_id is null or char_length(captain_id) <= 64),
  match_label text not null default '' check (char_length(match_label) <= 80),
  notes text not null default '' check (char_length(notes) <= 2000),
  is_favorite boolean not null default false,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index lineups_team_idx on public.lineups (team_id);
create index lineups_created_by_idx on public.lineups (created_by);
comment on table public.lineups is 'Compos des équipes : places (x, y en % du terrain), banc, capitaine, notes.';

create trigger lineups_updated_at
  before update on public.lineups
  for each row execute function public.set_updated_at();

alter table public.lineups enable row level security;
revoke all on public.lineups from anon, authenticated;
grant select, insert, update, delete on public.lineups to authenticated;

create policy "compos lues par qui gère l'équipe" on public.lineups for select to authenticated
  using ((select app_private.can_manage_team(team_id)));
create policy "compos créées par qui gère l'équipe" on public.lineups for insert to authenticated
  with check ((select app_private.can_manage_team(team_id)));
create policy "compos modifiées par qui gère l'équipe" on public.lineups for update to authenticated
  using ((select app_private.can_manage_team(team_id)))
  with check ((select app_private.can_manage_team(team_id)));
create policy "compos supprimées par qui gère l'équipe" on public.lineups for delete to authenticated
  using ((select app_private.can_manage_team(team_id)));
