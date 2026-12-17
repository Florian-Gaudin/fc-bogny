-- =============================================================================
-- Actualités du club
-- =============================================================================
create table public.news (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  category text not null default 'vie-du-club'
    check (category in ('resultats', 'vie-du-club', 'evenement', 'jeunes', 'partenaires')),
  -- Texte simple (paragraphes, listes « - », **gras**) : jamais de HTML
  body text not null default '' check (char_length(body) <= 8000),
  cover_path text check (cover_path is null or char_length(cover_path) <= 200),
  cover_alt text check (cover_alt is null or char_length(cover_alt) <= 200),
  photos text[] not null default '{}' check (cardinality(photos) <= 12),
  event_at timestamptz,
  event_place text check (event_place is null or char_length(event_place) <= 120),
  status text not null default 'brouillon' check (status in ('brouillon', 'publie')),
  -- Dans le futur : publication programmée
  published_at timestamptz,
  pinned boolean not null default false,
  -- Droit à l'image confirmé par l'auteur
  image_consent boolean not null default false,
  -- Actu de démonstration : visible des dirigeants seulement
  is_example boolean not null default false,
  author_id uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint news_published_has_date check (status = 'brouillon' or published_at is not null),
  constraint news_images_need_consent check (
    status = 'brouillon' or image_consent or (cover_path is null and cardinality(photos) = 0)
  )
);
create index news_published_idx on public.news (published_at desc);
create index news_author_idx on public.news (author_id);
comment on table public.news is 'Actualités du club. Publiques une fois publiées, sauf les exemples.';

create trigger news_updated_at
  before update on public.news
  for each row execute function public.set_updated_at();

alter table public.news enable row level security;
revoke all on public.news from anon, authenticated;
grant select on public.news to anon, authenticated;
grant insert, update, delete on public.news to authenticated;

create policy "actus publiées lues par tous" on public.news for select to anon, authenticated
  using (status = 'publie' and published_at <= now() and not is_example);
create policy "toutes les actus lues par les dirigeants" on public.news for select to authenticated
  using ((select app_private.is_staff()));
create policy "actus créées par les dirigeants" on public.news for insert to authenticated
  with check ((select app_private.is_staff()));
create policy "actus modifiées par les dirigeants" on public.news for update to authenticated
  using ((select app_private.is_staff()))
  with check ((select app_private.is_staff()));
create policy "actus supprimées par les dirigeants" on public.news for delete to authenticated
  using ((select app_private.is_staff()));

-- Images : lecture publique, envoi et suppression par les dirigeants
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('news', 'news', true, 4194304, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do nothing;

create policy "images d'actus listées par les dirigeants" on storage.objects for select to authenticated
  using (bucket_id = 'news' and (select app_private.is_staff()));
create policy "images d'actus envoyées par les dirigeants" on storage.objects for insert to authenticated
  with check (bucket_id = 'news' and (select app_private.is_staff()) and name ~ '^[0-9]{4}/[A-Za-z0-9_-]+\.(jpg|webp|png)$');
create policy "images d'actus supprimées par les dirigeants" on storage.objects for delete to authenticated
  using (bucket_id = 'news' and (select app_private.is_staff()));
