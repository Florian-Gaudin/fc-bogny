-- =============================================================================
-- Buvette : produits et prix communs à tout le club, accès donné compte par compte
-- =============================================================================

alter table public.profiles add column buvette_access boolean not null default false;
comment on column public.profiles.buvette_access is 'Peut tenir la caisse de la buvette (bénévole). Les dirigeants y ont toujours accès.';

create function app_private.can_use_buvette()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
     where p.id = (select auth.uid())
       and p.disabled_at is null
       and (p.buvette_access or p.role in ('dirigeant', 'president'))
  );
$$;
revoke all on function app_private.can_use_buvette() from public;
grant execute on function app_private.can_use_buvette() to authenticated;

-- Une seule ligne : la liste complète, dans l'ordre d'affichage, enregistrée d'un coup
create table public.buvette_catalog (
  id smallint primary key default 1 check (id = 1),
  products jsonb not null check (jsonb_typeof(products) = 'array' and jsonb_array_length(products) <= 80),
  updated_at timestamptz not null default now()
);
comment on table public.buvette_catalog is 'Produits de la buvette : [{id, name, priceCents, emoji, active}].';

create trigger buvette_catalog_updated_at
  before update on public.buvette_catalog
  for each row execute function public.set_updated_at();

alter table public.buvette_catalog enable row level security;
revoke all on public.buvette_catalog from anon, authenticated;
grant select, insert, update on public.buvette_catalog to authenticated;

create policy "produits lus par qui tient la buvette" on public.buvette_catalog for select to authenticated
  using ((select app_private.can_use_buvette()));
create policy "produits créés par les dirigeants" on public.buvette_catalog for insert to authenticated
  with check ((select app_private.is_staff()));
create policy "produits modifiés par les dirigeants" on public.buvette_catalog for update to authenticated
  using ((select app_private.is_staff()))
  with check ((select app_private.is_staff()));

create function public.set_buvette_access(p_user uuid, p_allowed boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform app_private.check_account_admin(p_user);
  update public.profiles p set buvette_access = p_allowed where p.id = p_user;
end;
$$;
revoke all on function public.set_buvette_access(uuid, boolean) from public, anon;
grant execute on function public.set_buvette_access(uuid, boolean) to authenticated;
