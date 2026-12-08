-- Journal des synchronisations FFF (manuelles et automatiques)
create table public.fff_sync_runs (
  id bigint generated always as identity primary key,
  ran_at timestamptz not null default now(),
  automatic boolean not null default false,
  created_count integer not null default 0 check (created_count >= 0),
  updated_count integer not null default 0 check (updated_count >= 0),
  standings_count integer not null default 0 check (standings_count >= 0),
  error text check (error is null or char_length(error) <= 500),
  ran_by uuid default auth.uid() references public.profiles (id) on delete set null
);

comment on table public.fff_sync_runs is 'Synchronisations FFF : sert à déclencher la mise à jour automatique toutes les 6 heures.';

create index fff_sync_runs_ran_at_idx on public.fff_sync_runs (ran_at desc);
create index fff_sync_runs_ran_by_idx on public.fff_sync_runs (ran_by);

alter table public.fff_sync_runs enable row level security;
revoke all on public.fff_sync_runs from anon, authenticated;
grant select, insert on public.fff_sync_runs to authenticated;

create policy "journal FFF lisible par les dirigeants"
  on public.fff_sync_runs for select to authenticated
  using ((select app_private.is_staff()));

create policy "journal FFF alimenté par les dirigeants"
  on public.fff_sync_runs for insert to authenticated
  with check ((select app_private.is_staff()) and ran_by = (select auth.uid()));
