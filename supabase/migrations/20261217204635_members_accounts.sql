-- =============================================================================
-- Étape 7 — Effectifs (fiches des membres) et gestion des comptes
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Comptes suspendus : plus aucun droit, immédiatement
-- -----------------------------------------------------------------------------
alter table public.profiles add column disabled_at timestamptz;
comment on column public.profiles.disabled_at is 'Compte suspendu par un dirigeant (plus aucun droit).';

create or replace function app_private.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role from public.profiles p where p.id = (select auth.uid()) and p.disabled_at is null;
$$;

-- -----------------------------------------------------------------------------
-- Fiches : une par personne du club, avec ou sans compte
-- -----------------------------------------------------------------------------
create table public.members (
  id uuid primary key default gen_random_uuid(),
  first_name text not null default '' check (char_length(first_name) <= 60),
  last_name text not null check (char_length(btrim(last_name)) between 1 and 60),
  kind text not null default 'joueur' check (kind in ('joueur', 'educateur', 'dirigeant', 'benevole')),
  -- L'année seulement (pas la date) : suffit à calculer la catégorie et à savoir qui est mineur
  birth_year smallint check (birth_year is null or birth_year between 1920 and 2100),
  shirt_number smallint check (shirt_number is null or shirt_number between 0 and 99),
  field_position text check (field_position is null or field_position in ('gardien', 'defenseur', 'milieu', 'attaquant')),
  phone text check (phone is null or phone ~ '^\+?[0-9 .()/-]{6,24}$'),
  email text check (email is null or (email like '%_@_%' and char_length(email) <= 120)),
  -- Droit à l'image : null = pas encore demandé
  photo_consent boolean,
  photo_consent_on date,
  active boolean not null default true,
  profile_id uuid unique references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.members is 'Fiches des membres du club. Aucune donnée de santé.';

create trigger members_updated_at
  before update on public.members
  for each row execute function public.set_updated_at();

create table public.member_teams (
  member_id uuid not null references public.members (id) on delete cascade,
  team_id bigint not null references public.teams (id) on delete cascade,
  primary key (member_id, team_id)
);
create index member_teams_team_idx on public.member_teams (team_id);

create table public.member_guardians (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  phone text check (phone is null or phone ~ '^\+?[0-9 .()/-]{6,24}$'),
  email text check (email is null or (email like '%_@_%' and char_length(email) <= 120)),
  sort_order smallint not null default 0
);
create index member_guardians_member_idx on public.member_guardians (member_id);
comment on table public.member_guardians is 'Parents ou responsables d''un membre mineur.';

-- Peut voir et modifier une fiche : dirigeants (toutes), coach (celles de ses équipes)
create function app_private.can_manage_member(p_member uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app_private.is_staff()
      or exists (select 1 from public.member_teams mt
                  where mt.member_id = p_member and app_private.can_manage_team(mt.team_id));
$$;
revoke all on function app_private.can_manage_member(uuid) from public;
grant execute on function app_private.can_manage_member(uuid) to authenticated;

-- La personne elle-même (compte relié)
create function app_private.is_my_member(p_member uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.members m where m.id = p_member and m.profile_id = (select auth.uid()));
$$;
revoke all on function app_private.is_my_member(uuid) from public;
grant execute on function app_private.is_my_member(uuid) to authenticated;

alter table public.members enable row level security;
alter table public.member_teams enable row level security;
alter table public.member_guardians enable row level security;
revoke all on public.members, public.member_teams, public.member_guardians from anon, authenticated;
-- Lecture directe ; écriture par save_member (fiche, équipes et parents en une seule fois)
grant select on public.members, public.member_teams, public.member_guardians to authenticated;
grant delete on public.members to authenticated;

create policy "fiches lues par les responsables et la personne" on public.members for select to authenticated
  using (
    (select app_private.is_staff())
    or profile_id = (select auth.uid())
    or app_private.can_manage_member(id)
  );
create policy "fiches supprimées par les dirigeants" on public.members for delete to authenticated
  using ((select app_private.is_staff()));
create policy "équipes des fiches lues comme les fiches" on public.member_teams for select to authenticated
  using (
    (select app_private.is_staff())
    or app_private.can_manage_member(member_id)
    or app_private.is_my_member(member_id)
  );
create policy "parents lus comme les fiches" on public.member_guardians for select to authenticated
  using (
    (select app_private.is_staff())
    or app_private.can_manage_member(member_id)
    or app_private.is_my_member(member_id)
  );

-- -----------------------------------------------------------------------------
-- Enregistrement d'une fiche. Seules les clés présentes dans p_data changent.
-- p_teams : équipes voulues (un coach n'agit que sur les siennes) ; null = inchangé.
-- p_guardians : liste complète des parents ; null = inchangé.
-- -----------------------------------------------------------------------------
create function public.save_member(p_id uuid, p_data jsonb, p_teams bigint[] default null, p_guardians jsonb default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_staff boolean := app_private.is_staff();
  v_id uuid := coalesce(p_id, gen_random_uuid());
  v_data jsonb := coalesce(p_data, '{}'::jsonb);
  v_exists boolean;
  v_mine bigint[];
begin
  select array_agg(t.id) into v_mine from public.teams t where app_private.can_manage_team(t.id);
  if not v_staff and v_mine is null then
    raise exception 'Réservé aux dirigeants et aux coachs' using errcode = '42501';
  end if;
  v_mine := coalesce(v_mine, '{}');

  v_exists := exists (select 1 from public.members m where m.id = v_id);
  if not v_staff then
    if v_exists and not app_private.can_manage_member(v_id) then
      raise exception 'Cette personne n''est pas dans tes équipes' using errcode = '42501';
    end if;
    if not v_exists and not coalesce(p_teams, '{}') && v_mine then
      raise exception 'Choisis au moins une de tes équipes' using errcode = '42501';
    end if;
    -- Le type de membre et l'archivage relèvent des dirigeants
    v_data := v_data - 'kind' - 'active';
  end if;

  if not v_exists then
    insert into public.members (id, first_name, last_name)
    values (v_id, coalesce(btrim(v_data ->> 'first_name'), ''), coalesce(btrim(v_data ->> 'last_name'), ''));
  end if;

  update public.members m set
    first_name = case when v_data ? 'first_name' then coalesce(btrim(v_data ->> 'first_name'), '') else m.first_name end,
    last_name = case when v_data ? 'last_name' then coalesce(btrim(v_data ->> 'last_name'), '') else m.last_name end,
    kind = case when v_data ? 'kind' then v_data ->> 'kind' else m.kind end,
    birth_year = case when v_data ? 'birth_year' then (v_data ->> 'birth_year')::smallint else m.birth_year end,
    shirt_number = case when v_data ? 'shirt_number' then (v_data ->> 'shirt_number')::smallint else m.shirt_number end,
    field_position = case when v_data ? 'field_position' then nullif(v_data ->> 'field_position', '') else m.field_position end,
    phone = case when v_data ? 'phone' then nullif(btrim(v_data ->> 'phone'), '') else m.phone end,
    email = case when v_data ? 'email' then nullif(lower(btrim(v_data ->> 'email')), '') else m.email end,
    photo_consent = case when v_data ? 'photo_consent' then (v_data ->> 'photo_consent')::boolean else m.photo_consent end,
    photo_consent_on = case
      when not v_data ? 'photo_consent' or (v_data ->> 'photo_consent')::boolean is not distinct from m.photo_consent then m.photo_consent_on
      when v_data ->> 'photo_consent' is null then null
      else (now() at time zone 'Europe/Paris')::date
    end,
    active = case when v_data ? 'active' then (v_data ->> 'active')::boolean else m.active end
  where m.id = v_id;

  if p_teams is not null then
    delete from public.member_teams mt
     where mt.member_id = v_id and mt.team_id = any (v_mine) and not mt.team_id = any (p_teams);
    insert into public.member_teams (member_id, team_id)
    select v_id, t from unnest(p_teams) as t where t = any (v_mine)
    on conflict do nothing;
  end if;

  if p_guardians is not null then
    if jsonb_typeof(p_guardians) <> 'array' or jsonb_array_length(p_guardians) > 4 then
      raise exception 'Quatre parents au plus par fiche' using errcode = '22023';
    end if;
    delete from public.member_guardians g where g.member_id = v_id;
    insert into public.member_guardians (member_id, name, phone, email, sort_order)
    select v_id, btrim(g.value ->> 'name'), nullif(btrim(g.value ->> 'phone'), ''), nullif(lower(btrim(g.value ->> 'email')), ''), g.ordinality
      from jsonb_array_elements(p_guardians) with ordinality as g;
  end if;

  return v_id;
end;
$$;
revoke all on function public.save_member(uuid, jsonb, bigint[], jsonb) from public, anon;
grant execute on function public.save_member(uuid, jsonb, bigint[], jsonb) to authenticated;

-- Import d'une liste : tout passe, ou rien. [{id?, data, teams, guardians}]
create function public.import_members(p_rows jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row jsonb;
  v_n integer := 0;
begin
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 600 then
    raise exception 'Import limité à 600 personnes à la fois' using errcode = '22023';
  end if;
  for v_row in select value from jsonb_array_elements(p_rows) loop
    perform public.save_member(
      (v_row ->> 'id')::uuid,
      v_row -> 'data',
      (select array_agg(value::bigint) from jsonb_array_elements_text(v_row -> 'teams')),
      case when jsonb_typeof(v_row -> 'guardians') = 'array' then v_row -> 'guardians' end
    );
    v_n := v_n + 1;
  end loop;
  return v_n;
end;
$$;
revoke all on function public.import_members(jsonb) from public, anon;
grant execute on function public.import_members(jsonb) to authenticated;

-- Relie (ou délie, p_profile null) un compte à une fiche
create function public.link_member_account(p_member uuid, p_profile uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not app_private.is_staff() then
    raise exception 'Réservé aux dirigeants' using errcode = '42501';
  end if;
  if p_profile is not null and exists (select 1 from public.members m where m.profile_id = p_profile and m.id <> p_member) then
    raise exception 'Ce compte est déjà relié à une autre fiche' using errcode = '23505';
  end if;
  update public.members m set profile_id = p_profile where m.id = p_member;
  if not found then
    raise exception 'Fiche introuvable' using errcode = 'P0002';
  end if;
end;
$$;
revoke all on function public.link_member_account(uuid, uuid) from public, anon;
grant execute on function public.link_member_account(uuid, uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- Gestion des comptes
-- -----------------------------------------------------------------------------
create function public.club_accounts()
returns table (
  id uuid,
  email text,
  first_name text,
  last_name text,
  role public.app_role,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  disabled_at timestamptz,
  member_number integer,
  valid_season text,
  member_id uuid
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not app_private.is_staff() then
    raise exception 'Réservé aux dirigeants' using errcode = '42501';
  end if;
  return query
    select p.id, u.email::text, p.first_name, p.last_name, p.role, p.created_at, u.last_sign_in_at, p.disabled_at,
           c.member_number, c.valid_season, m.id
      from public.profiles p
      join auth.users u on u.id = p.id
      left join public.member_cards c on c.profile_id = p.id
      left join public.members m on m.profile_id = p.id;
end;
$$;
revoke all on function public.club_accounts() from public, anon;
grant execute on function public.club_accounts() to authenticated;

-- Même règle que pour les rôles : le président agit sur tous, un dirigeant sur les
-- supporters, joueurs et coachs ; jamais sur soi-même
create function app_private.check_account_admin(p_user uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_role public.app_role;
begin
  if not app_private.is_staff() then
    raise exception 'Réservé aux dirigeants' using errcode = '42501';
  end if;
  if p_user = (select auth.uid()) then
    raise exception 'Impossible sur ton propre compte' using errcode = '42501';
  end if;
  select p.role into v_role from public.profiles p where p.id = p_user;
  if v_role is null then
    raise exception 'Membre introuvable' using errcode = 'P0002';
  end if;
  if not app_private.is_president() and v_role not in ('supporter', 'joueur', 'coach') then
    raise exception 'Seul le président peut agir sur ce compte' using errcode = '42501';
  end if;
end;
$$;
revoke all on function app_private.check_account_admin(uuid) from public, anon, authenticated;

create function public.set_account_name(p_user uuid, p_first text, p_last text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform app_private.check_account_admin(p_user);
  update public.profiles p set first_name = nullif(btrim(p_first), ''), last_name = nullif(btrim(p_last), '') where p.id = p_user;
end;
$$;
revoke all on function public.set_account_name(uuid, text, text) from public, anon;
grant execute on function public.set_account_name(uuid, text, text) to authenticated;

-- Suspendre : droits retirés tout de suite, sessions fermées, connexion refusée
create function public.set_account_disabled(p_user uuid, p_disabled boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform app_private.check_account_admin(p_user);
  update public.profiles p set disabled_at = case when p_disabled then now() end where p.id = p_user;
  update auth.users u set banned_until = case when p_disabled then now() + interval '100 years' end where u.id = p_user;
  if p_disabled then
    delete from auth.sessions s where s.user_id = p_user;
  end if;
end;
$$;
revoke all on function public.set_account_disabled(uuid, boolean) from public, anon;
grant execute on function public.set_account_disabled(uuid, boolean) to authenticated;

-- Supprimer définitivement (président) : la fiche du membre reste, sans compte
create function public.delete_account(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not app_private.is_president() then
    raise exception 'Seul le président peut supprimer un compte' using errcode = '42501';
  end if;
  perform app_private.check_account_admin(p_user);
  delete from auth.users u where u.id = p_user;
end;
$$;
revoke all on function public.delete_account(uuid) from public, anon;
grant execute on function public.delete_account(uuid) to authenticated;

-- Carte perdue ou QR code partagé : l'ancien QR code ne marche plus
create function public.renew_card_token(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user is distinct from (select auth.uid()) then
    perform app_private.check_account_admin(p_user);
  end if;
  update public.member_cards c set token = gen_random_uuid() where c.profile_id = p_user;
end;
$$;
revoke all on function public.renew_card_token(uuid) from public, anon;
grant execute on function public.renew_card_token(uuid) to authenticated;

-- Modération : un dirigeant peut retirer une photo inadaptée
create policy "photo retirée par les dirigeants" on public.profile_photos for delete to authenticated
  using ((select app_private.is_staff()));
