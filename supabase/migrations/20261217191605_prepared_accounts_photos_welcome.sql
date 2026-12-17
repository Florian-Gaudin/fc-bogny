-- =============================================================================
-- Comptes préparés à l'avance, photos de profil, message de bienvenue
-- =============================================================================

-- Comptes préparés : rôle, nom et photo posés à la première connexion de l'adresse.
-- Schéma privé : jamais lisible via l'API. Les données sont saisies à la main, jamais dans le dépôt.
create table app_private.prepared_accounts (
  email text primary key check (email = lower(btrim(email)) and email like '%_@_%'),
  role public.app_role not null default 'supporter',
  first_name text check (first_name is null or char_length(first_name) between 1 and 60),
  last_name text check (last_name is null or char_length(last_name) between 1 and 60),
  photo text,
  created_at timestamptz not null default now(),
  applied_at timestamptz
);
alter table app_private.prepared_accounts enable row level security;
revoke all on app_private.prepared_accounts from public, anon, authenticated;
comment on table app_private.prepared_accounts is
  'Comptes préparés : appliqués une seule fois, à la création du compte avec cette adresse.';

-- Photo de profil (vignette carrée) : visible de la personne et des dirigeants
create table public.profile_photos (
  profile_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  image text not null check (
    char_length(image) <= 120000
    and image ~ '^data:image/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$'
  ),
  updated_at timestamptz not null default now()
);
comment on table public.profile_photos is 'Vignette de profil (data URL), supprimée avec le compte.';

create trigger profile_photos_updated_at
  before update on public.profile_photos
  for each row execute function public.set_updated_at();

alter table public.profile_photos enable row level security;
revoke all on public.profile_photos from anon, authenticated;
grant select, insert, update, delete on public.profile_photos to authenticated;

create policy "photo visible par soi-même ou les dirigeants" on public.profile_photos for select to authenticated
  using (profile_id = (select auth.uid()) or (select app_private.is_staff()));
create policy "photo ajoutée par soi-même" on public.profile_photos for insert to authenticated
  with check (profile_id = (select auth.uid()));
create policy "photo modifiée par soi-même" on public.profile_photos for update to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));
create policy "photo supprimée par soi-même" on public.profile_photos for delete to authenticated
  using (profile_id = (select auth.uid()));

-- Message de bienvenue : affiché tant qu'il n'a pas été fermé (les comptes existants ne le verront pas)
alter table public.profiles add column welcomed_at timestamptz;
comment on column public.profiles.welcomed_at is 'Message de bienvenue déjà vu.';
update public.profiles set welcomed_at = now() where welcomed_at is null;
grant update (welcomed_at) on public.profiles to authenticated;

-- Création du profil : applique le compte préparé s'il y en a un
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
