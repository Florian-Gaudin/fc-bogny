-- =============================================================================
-- Buvette : ventes mises en commun (envoyées par chaque caisse, même après coup)
-- =============================================================================

create table public.buvette_sales (
  -- Identifiant créé par la caisse : renvoyer deux fois la même vente est sans effet
  id text primary key check (char_length(id) between 8 and 64),
  sold_at timestamptz not null,
  day date not null,
  lines jsonb not null check (jsonb_typeof(lines) = 'array' and jsonb_array_length(lines) between 1 and 60),
  total_cents integer not null check (total_cents between 0 and 1000000),
  method text not null check (method in ('especes', 'carte', 'cheque')),
  received_cents integer check (received_cents is null or received_cents between 0 and 1000000),
  sold_by uuid default auth.uid() references public.profiles (id) on delete set null,
  -- Une vente annulée reste en base : on garde la trace
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index buvette_sales_updated_idx on public.buvette_sales (updated_at);
create index buvette_sales_sold_by_idx on public.buvette_sales (sold_by);
comment on table public.buvette_sales is 'Ventes de toutes les caisses de la buvette.';

-- Heure du serveur à chaque écriture : sert de repère pour ne relire que les nouveautés
create trigger buvette_sales_updated_at
  before update on public.buvette_sales
  for each row execute function public.set_updated_at();

alter table public.buvette_sales enable row level security;
revoke all on public.buvette_sales from anon, authenticated;
grant select on public.buvette_sales to authenticated;
grant insert (id, sold_at, day, lines, total_cents, method, received_cents, cancelled_at) on public.buvette_sales to authenticated;
grant update (cancelled_at) on public.buvette_sales to authenticated;

create policy "ventes lues par qui tient la buvette" on public.buvette_sales for select to authenticated
  using ((select app_private.can_use_buvette()));
create policy "ventes enregistrées par qui tient la buvette" on public.buvette_sales for insert to authenticated
  with check ((select app_private.can_use_buvette()) and sold_by = (select auth.uid()));
create policy "ventes annulées par qui tient la buvette" on public.buvette_sales for update to authenticated
  using ((select app_private.can_use_buvette()))
  with check ((select app_private.can_use_buvette()));
