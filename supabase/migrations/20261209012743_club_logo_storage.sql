-- Logo du club : espace de stockage public en lecture, écriture réservée au président.
-- SVG refusé : un SVG peut contenir du script.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('club', 'club', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "logo du club : lecture par le président"
  on storage.objects for select to authenticated
  using (bucket_id = 'club' and (select app_private.is_president()));

create policy "logo du club : envoi par le président"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'club' and (select app_private.is_president()) and name ~ '^logo/[A-Za-z0-9_-]+\.(png|jpg|webp)$');

create policy "logo du club : suppression par le président"
  on storage.objects for delete to authenticated
  using (bucket_id = 'club' and (select app_private.is_president()));

-- Réglages : chemin du logo et textes bornés
alter table public.club_settings
  add constraint club_settings_logo_path check (logo_path is null or logo_path ~ '^logo/[A-Za-z0-9_-]+\.(png|jpg|webp)$'),
  add constraint club_settings_name_len check (char_length(btrim(name)) between 1 and 80),
  add constraint club_settings_short_name_len check (char_length(btrim(short_name)) between 1 and 30),
  add constraint club_settings_acronym_len check (char_length(btrim(acronym)) between 1 and 6),
  add constraint club_settings_stadium_len check (char_length(btrim(stadium_name)) between 1 and 120 and char_length(stadium_address) <= 200),
  add constraint club_settings_first_team_len check (char_length(btrim(first_team_name)) between 1 and 60 and char_length(first_team_competition) <= 80);
