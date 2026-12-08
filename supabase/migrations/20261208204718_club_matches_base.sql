-- =============================================================================
-- Étape 2 — Socle : réglages du club, équipes, matchs
-- Lecture publique (le calendrier et l'identité du club ne sont pas des données
-- personnelles). L'écriture sera ouverte aux dirigeants à l'étape 2 ter, une
-- fois les rôles en place : d'ici là, aucune politique d'écriture = aucune écriture.
-- =============================================================================

-- Fonction utilitaire : met à jour updated_at ---------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Saison sportive (bascule au 1er juillet, heure de Paris) ---------------------
create or replace function public.season_for(ts timestamptz)
returns text
language sql
immutable
security invoker
set search_path = ''
as $$
  select case
    when extract(month from (ts at time zone 'Europe/Paris')) >= 7
      then extract(year from (ts at time zone 'Europe/Paris'))::int || '-' || (extract(year from (ts at time zone 'Europe/Paris'))::int + 1)
    else (extract(year from (ts at time zone 'Europe/Paris'))::int - 1) || '-' || extract(year from (ts at time zone 'Europe/Paris'))::int
  end;
$$;

-- -----------------------------------------------------------------------------
-- Réglages du club (une seule ligne)
-- -----------------------------------------------------------------------------
create table public.club_settings (
  id smallint primary key default 1 check (id = 1),
  name text not null,
  short_name text not null,
  acronym text not null,
  founded_year smallint not null check (founded_year between 1850 and 2100),
  stadium_name text not null,
  stadium_address text not null,
  first_team_name text not null,
  first_team_competition text not null,
  primary_color text not null check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  secondary_color text not null check (secondary_color ~ '^#[0-9A-Fa-f]{6}$'),
  accent_color text not null check (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  logo_path text,
  facebook_url text check (facebook_url is null or facebook_url ~ '^https://'),
  instagram_url text check (instagram_url is null or instagram_url ~ '^https://'),
  motm_default_hours smallint not null default 48 check (motm_default_hours between 1 and 336),
  motm_allow_self_vote boolean not null default false,
  motm_supporters_can_vote boolean not null default true,
  pred_points_exact smallint not null default 3 check (pred_points_exact >= 0),
  pred_points_result smallint not null default 1 check (pred_points_result >= 0),
  updated_at timestamptz not null default now()
);

comment on table public.club_settings is 'Identité et réglages du club (ligne unique id = 1), modifiables par le président.';

create trigger club_settings_updated_at
  before update on public.club_settings
  for each row execute function public.set_updated_at();

insert into public.club_settings (
  name, short_name, acronym, founded_year,
  stadium_name, stadium_address,
  first_team_name, first_team_competition,
  primary_color, secondary_color, accent_color
) values (
  'FC Bogny-sur-Meuse', 'FC Bogny', 'FCB', 1906,
  'Stade Pierre Malicet', 'Stade Pierre Malicet, 08120 Bogny-sur-Meuse',
  'Seniors A', 'R1 Grand-Est',
  '#FD0100', '#00B7F0', '#181818'
);

-- -----------------------------------------------------------------------------
-- Équipes
-- -----------------------------------------------------------------------------
create table public.teams (
  id bigint generated always as identity primary key,
  name text not null unique,
  category text not null,
  format text not null default '11' check (format in ('11', '8')),
  default_competition text,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now()
);

comment on table public.teams is 'Équipes du club (Seniors A, U15…).';

insert into public.teams (name, category, format, default_competition, sort_order)
values ('Seniors A', 'Seniors', '11', 'R1 Grand-Est', 1);

-- -----------------------------------------------------------------------------
-- Matchs
-- -----------------------------------------------------------------------------
create type public.match_status as enum ('prevu', 'joue', 'reporte', 'annule');

create table public.matches (
  id bigint generated always as identity primary key,
  team_id bigint not null references public.teams (id) on delete restrict,
  season text not null check (season ~ '^\d{4}-\d{4}$'),
  competition text,
  opponent text not null check (length(trim(opponent)) > 0),
  is_home boolean not null default true,
  meeting_at timestamptz,
  kickoff_at timestamptz not null,
  venue_name text,
  venue_address text,
  status public.match_status not null default 'prevu',
  score_for smallint check (score_for >= 0),
  score_against smallint check (score_against >= 0),
  scorers text,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint matches_meeting_before_kickoff check (meeting_at is null or meeting_at <= kickoff_at),
  constraint matches_score_pair check ((score_for is null) = (score_against is null))
);

comment on table public.matches is 'Calendrier des matchs du club (public).';

create index matches_kickoff_at_idx on public.matches (kickoff_at);
create index matches_team_id_idx on public.matches (team_id);
create index matches_created_by_idx on public.matches (created_by);

-- Valeurs par défaut : saison calculée, stade du club pour les matchs à domicile
create or replace function public.matches_fill_defaults()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.season is null then
      new.season := public.season_for(new.kickoff_at);
    end if;
  elsif new.kickoff_at is distinct from old.kickoff_at then
    new.season := public.season_for(new.kickoff_at);
  end if;
  if new.is_home and new.venue_name is null then
    select s.stadium_name, s.stadium_address
      into new.venue_name, new.venue_address
      from public.club_settings s
     where s.id = 1;
  end if;
  if new.competition is null then
    select t.default_competition into new.competition
      from public.teams t
     where t.id = new.team_id;
  end if;
  return new;
end;
$$;

create trigger matches_fill_defaults
  before insert or update on public.matches
  for each row execute function public.matches_fill_defaults();

create trigger matches_updated_at
  before update on public.matches
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Droits et RLS
-- -----------------------------------------------------------------------------
alter table public.club_settings enable row level security;
alter table public.teams enable row level security;
alter table public.matches enable row level security;

-- Droits explicites (indépendants du réglage « accès automatique » du projet)
revoke all on public.club_settings, public.teams, public.matches from anon, authenticated;
grant select on public.club_settings, public.teams, public.matches to anon, authenticated;
grant insert, update, delete on public.teams, public.matches to authenticated;
grant update on public.club_settings to authenticated;

-- Lecture publique
create policy "club_settings lisibles par tous"
  on public.club_settings for select
  to anon, authenticated
  using (true);

create policy "teams lisibles par tous"
  on public.teams for select
  to anon, authenticated
  using (true);

create policy "matches lisibles par tous"
  on public.matches for select
  to anon, authenticated
  using (true);

-- Aucune politique d'écriture pour l'instant : les rôles (président, dirigeant)
-- arrivent à l'étape 2 ter avec les politiques correspondantes.
