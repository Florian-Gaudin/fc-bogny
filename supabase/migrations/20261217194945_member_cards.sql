-- =============================================================================
-- Étape 6 — Carte de membre : numéro, QR code, validité pour la saison
-- =============================================================================

-- Le n° 1 reste libre : il s'attribue à la main (compte préparé)
create sequence app_private.member_number_seq start with 2;

create table public.member_cards (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  member_number integer not null unique default nextval('app_private.member_number_seq') check (member_number > 0),
  -- Contenu du QR code : jeton au hasard, aucune donnée personnelle
  token uuid not null unique default gen_random_uuid(),
  -- Dernière saison pour laquelle un dirigeant a validé l'inscription
  valid_season text check (valid_season is null or valid_season ~ '^\d{4}-\d{4}$'),
  created_at timestamptz not null default now()
);
comment on table public.member_cards is 'Carte de membre de chaque compte. Valide si valid_season = saison en cours.';

alter table public.member_cards enable row level security;
revoke all on public.member_cards from anon, authenticated;
grant select on public.member_cards to authenticated;
grant update (valid_season) on public.member_cards to authenticated;

create policy "carte lisible par soi-même ou les dirigeants" on public.member_cards for select to authenticated
  using (profile_id = (select auth.uid()) or (select app_private.is_staff()));
-- Un dirigeant valide pour la saison en cours, ou retire la validation
create policy "carte validée par les dirigeants" on public.member_cards for update to authenticated
  using ((select app_private.is_staff()))
  with check (
    (select app_private.is_staff())
    and (valid_season is null or valid_season = public.season_for(now()))
  );

insert into public.member_cards (profile_id)
select p.id from public.profiles p order by p.created_at
on conflict do nothing;

-- Vérification d'un QR code : réservée aux dirigeants
create function public.verify_member_card(p_token uuid)
returns table (
  first_name text,
  last_name text,
  role public.app_role,
  member_number integer,
  photo text,
  valid_season text,
  is_valid boolean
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
    select p.first_name, p.last_name, p.role, c.member_number, ph.image, c.valid_season,
           coalesce(c.valid_season = public.season_for(now()), false)
      from public.member_cards c
      join public.profiles p on p.id = c.profile_id
      left join public.profile_photos ph on ph.profile_id = c.profile_id
     where c.token = p_token;
end;
$$;
revoke all on function public.verify_member_card(uuid) from public, anon;
grant execute on function public.verify_member_card(uuid) to authenticated;

-- Création du profil : ajoute la carte ; celle d'un compte préparé par le club est déjà valide
alter table app_private.prepared_accounts add column member_number integer check (member_number is null or member_number > 0);

create or replace function app_private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_president_email text;
  v_prepared app_private.prepared_accounts;
begin
  select lower(c.value) into v_president_email from app_private.config c where c.key = 'president_email';
  select * into v_prepared from app_private.prepared_accounts a
   where a.email = lower(new.email) and a.applied_at is null
     for update;

  insert into public.profiles (id, role, first_name, last_name)
  values (
    new.id,
    case
      when v_prepared.email is not null then v_prepared.role
      when v_president_email is not null
       and lower(new.email) = v_president_email
       and not exists (select 1 from public.profiles p where p.role = 'president')
        then 'president'::public.app_role
      else 'supporter'::public.app_role
    end,
    v_prepared.first_name,
    v_prepared.last_name
  );

  insert into public.member_cards (profile_id, member_number, valid_season)
  values (
    new.id,
    coalesce(
      -- Numéro réservé déjà pris : on retombe sur le suivant plutôt que de bloquer la connexion
      (select v_prepared.member_number where not exists
        (select 1 from public.member_cards c where c.member_number = v_prepared.member_number)),
      nextval('app_private.member_number_seq')
    ),
    case when v_prepared.email is not null then public.season_for(now()) end
  );

  if v_prepared.email is not null then
    if v_prepared.photo is not null then
      insert into public.profile_photos (profile_id, image) values (new.id, v_prepared.photo);
    end if;
    -- Une seule fois, sans garder la photo en double
    update app_private.prepared_accounts a set applied_at = now(), photo = null where a.email = v_prepared.email;
  end if;
  return new;
end;
$$;
