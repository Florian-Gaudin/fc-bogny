-- =============================================================================
-- « Le vestiaire des idées » : les fonctions que chacun aimerait voir arriver
-- =============================================================================
create table public.idea_wishlists (
  profile_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  -- Identifiants d'idées, dans l'ordre voulu (les premières en priorité)
  picks jsonb not null default '[]'::jsonb check (jsonb_typeof(picks) = 'array' and jsonb_array_length(picks) <= 40),
  note text not null default '' check (char_length(note) <= 1000),
  sent_at timestamptz,
  updated_at timestamptz not null default now()
);
comment on table public.idea_wishlists is 'Idées retenues par chaque dirigeant pour la suite de l''app.';

create trigger idea_wishlists_updated_at
  before update on public.idea_wishlists
  for each row execute function public.set_updated_at();

alter table public.idea_wishlists enable row level security;
revoke all on public.idea_wishlists from anon, authenticated;
grant select, insert, update on public.idea_wishlists to authenticated;

create policy "choix lus par soi-même, et par les dirigeants une fois envoyés" on public.idea_wishlists for select to authenticated
  using (profile_id = (select auth.uid()) or (sent_at is not null and (select app_private.is_staff())));
create policy "choix créés par les dirigeants" on public.idea_wishlists for insert to authenticated
  with check (profile_id = (select auth.uid()) and (select app_private.is_staff()));
create policy "choix modifiés par leur auteur" on public.idea_wishlists for update to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()) and (select app_private.is_staff()));
