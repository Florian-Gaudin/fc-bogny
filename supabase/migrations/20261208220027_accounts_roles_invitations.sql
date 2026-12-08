-- =============================================================================
-- Étape 2 ter — Comptes, rôles, invitations ; écriture réservée aux dirigeants
-- =============================================================================

-- Rôles, du moins au plus élevé (l'ordre de l'enum sert aux comparaisons)
create type public.app_role as enum ('supporter', 'joueur', 'dirigeant', 'president');

-- -----------------------------------------------------------------------------
-- Schéma privé : non exposé par l'API, contient les fonctions d'autorisation
-- -----------------------------------------------------------------------------
create schema if not exists app_private;
revoke all on schema app_private from public;
grant usage on schema app_private to anon, authenticated;

-- Réglages privés (ex. président_email) : jamais lisibles via l'API
create table app_private.config (
  key text primary key,
  value text not null
);
revoke all on app_private.config from public, anon, authenticated;
comment on table app_private.config is
  'Réglages privés. president_email : le premier compte créé avec cette adresse devient président.';

-- -----------------------------------------------------------------------------
-- Profils (un par compte)
-- -----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text check (first_name is null or char_length(first_name) between 1 and 60),
  last_name text check (last_name is null or char_length(last_name) between 1 and 60),
  role public.app_role not null default 'supporter',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Profil de chaque compte : prénom, nom, rôle dans l''app.';

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Fonctions d'autorisation (security definer, dans le schéma privé)
-- -----------------------------------------------------------------------------
create function app_private.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role from public.profiles p where p.id = (select auth.uid());
$$;

create function app_private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(app_private.current_app_role() in ('dirigeant', 'president'), false);
$$;

create function app_private.is_president()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(app_private.current_app_role() = 'president', false);
$$;

revoke all on function app_private.current_app_role() from public;
revoke all on function app_private.is_staff() from public;
revoke all on function app_private.is_president() from public;
grant execute on function app_private.current_app_role() to anon, authenticated;
grant execute on function app_private.is_staff() to anon, authenticated;
grant execute on function app_private.is_president() to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Création automatique du profil à l'inscription
-- -----------------------------------------------------------------------------
create function app_private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_president_email text;
begin
  select lower(c.value) into v_president_email from app_private.config c where c.key = 'president_email';
  insert into public.profiles (id, role)
  values (
    new.id,
    case
      when v_president_email is not null
       and lower(new.email) = v_president_email
       and not exists (select 1 from public.profiles p where p.role = 'president')
        then 'president'::public.app_role
      else 'supporter'::public.app_role
    end
  );
  return new;
end;
$$;

revoke all on function app_private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function app_private.handle_new_user();

-- -----------------------------------------------------------------------------
-- Protection des rôles : seul le président les change ; il reste toujours un président
-- (les invitations passent par accept_invitation, qui lève le verrou le temps de l'opération)
-- -----------------------------------------------------------------------------
create function app_private.protect_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.id is distinct from old.id then
    raise exception 'Identifiant de profil non modifiable' using errcode = '42501';
  end if;

  if new.role is distinct from old.role then
    if (select auth.uid()) is not null
       and not app_private.is_president()
       and coalesce(current_setting('app.role_change_allowed', true), '') <> 'on' then
      raise exception 'Seul le président peut changer un rôle' using errcode = '42501';
    end if;

    if old.role = 'president'
       and (select count(*) from public.profiles p where p.role = 'president') <= 1 then
      raise exception 'Le club doit garder au moins un président' using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function app_private.protect_profile() from public, anon, authenticated;

create trigger profiles_protect
  before update on public.profiles
  for each row execute function app_private.protect_profile();

-- RLS des profils
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (first_name, last_name, role) on public.profiles to authenticated;

create policy "profil lisible par soi-même ou les dirigeants"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or (select app_private.is_staff()));

create policy "profil modifiable par soi-même ou le président"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()) or (select app_private.is_president()))
  with check (id = (select auth.uid()) or (select app_private.is_president()));

-- -----------------------------------------------------------------------------
-- Invitations (lien à partager, rôle pré-attribué)
-- -----------------------------------------------------------------------------
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  token uuid not null unique default gen_random_uuid(),
  role public.app_role not null,
  label text check (label is null or char_length(label) <= 80),
  max_uses integer default 1 check (max_uses is null or max_uses > 0),
  use_count integer not null default 0 check (use_count >= 0),
  expires_at timestamptz not null default now() + interval '14 days',
  revoked_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

comment on table public.invitations is 'Liens d''invitation. max_uses null = lien de groupe illimité jusqu''à expiration.';

create index invitations_created_by_idx on public.invitations (created_by);

alter table public.invitations enable row level security;
revoke all on public.invitations from anon, authenticated;
grant select, insert, delete on public.invitations to authenticated;
grant update (revoked_at) on public.invitations to authenticated;

create policy "invitations visibles par les dirigeants"
  on public.invitations for select
  to authenticated
  using ((select app_private.is_staff()));

create policy "invitations créées par les dirigeants (rôles limités) ou le président"
  on public.invitations for insert
  to authenticated
  with check (
    (select app_private.is_staff())
    and (role in ('supporter', 'joueur') or (select app_private.is_president()))
  );

create policy "invitations révoquées par les dirigeants"
  on public.invitations for update
  to authenticated
  using ((select app_private.is_staff()))
  with check ((select app_private.is_staff()));

create policy "invitations supprimées par les dirigeants"
  on public.invitations for delete
  to authenticated
  using ((select app_private.is_staff()));

-- Aperçu d'une invitation avant connexion (le jeton est un secret non devinable)
create function public.invitation_preview(p_token uuid)
returns table (role public.app_role, is_valid boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select i.role,
         i.revoked_at is null
         and i.expires_at > now()
         and (i.max_uses is null or i.use_count < i.max_uses)
    from public.invitations i
   where i.token = p_token;
$$;

revoke all on function public.invitation_preview(uuid) from public;
grant execute on function public.invitation_preview(uuid) to anon, authenticated;

-- Acceptation : attribue le rôle s'il est plus élevé que le rôle actuel (jamais de rétrogradation)
create function public.accept_invitation(p_token uuid)
returns public.app_role
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_inv public.invitations;
  v_current public.app_role;
begin
  if v_uid is null then
    raise exception 'Connexion requise' using errcode = '28000';
  end if;

  select * into v_inv from public.invitations i where i.token = p_token for update;
  if not found then
    raise exception 'Invitation introuvable' using errcode = 'P0002';
  end if;
  if v_inv.revoked_at is not null
     or v_inv.expires_at <= now()
     or (v_inv.max_uses is not null and v_inv.use_count >= v_inv.max_uses) then
    raise exception 'Invitation expirée ou déjà utilisée' using errcode = '22023';
  end if;

  select p.role into v_current from public.profiles p where p.id = v_uid;
  if v_current is null then
    raise exception 'Profil introuvable' using errcode = 'P0002';
  end if;

  update public.invitations set use_count = use_count + 1 where id = v_inv.id;

  if v_inv.role > v_current then
    perform set_config('app.role_change_allowed', 'on', true);
    update public.profiles set role = v_inv.role where id = v_uid;
    perform set_config('app.role_change_allowed', 'off', true);
    return v_inv.role;
  end if;

  return v_current;
end;
$$;

revoke all on function public.accept_invitation(uuid) from public, anon;
grant execute on function public.accept_invitation(uuid) to authenticated;

-- Liste des membres avec e-mail (dirigeants uniquement)
create function public.club_members()
returns table (
  id uuid,
  email text,
  first_name text,
  last_name text,
  role public.app_role,
  created_at timestamptz,
  last_sign_in_at timestamptz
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
    select p.id, u.email::text, p.first_name, p.last_name, p.role, p.created_at, u.last_sign_in_at
      from public.profiles p
      join auth.users u on u.id = p.id
     order by p.role desc, p.last_name nulls last, p.first_name nulls last;
end;
$$;

revoke all on function public.club_members() from public, anon;
grant execute on function public.club_members() to authenticated;

-- -----------------------------------------------------------------------------
-- Écriture des équipes, matchs et réglages
-- -----------------------------------------------------------------------------
create policy "équipes créées par les dirigeants"
  on public.teams for insert to authenticated
  with check ((select app_private.is_staff()));
create policy "équipes modifiées par les dirigeants"
  on public.teams for update to authenticated
  using ((select app_private.is_staff()))
  with check ((select app_private.is_staff()));
create policy "équipes supprimées par les dirigeants"
  on public.teams for delete to authenticated
  using ((select app_private.is_staff()));

create policy "matchs créés par les dirigeants"
  on public.matches for insert to authenticated
  with check ((select app_private.is_staff()));
create policy "matchs modifiés par les dirigeants"
  on public.matches for update to authenticated
  using ((select app_private.is_staff()))
  with check ((select app_private.is_staff()));
create policy "matchs supprimés par les dirigeants"
  on public.matches for delete to authenticated
  using ((select app_private.is_staff()));

create policy "réglages du club modifiés par le président"
  on public.club_settings for update to authenticated
  using ((select app_private.is_president()))
  with check ((select app_private.is_president()));
