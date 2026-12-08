-- Synchronisation du calendrier avec l'API de la FFF (données publiques de compétition)

-- Numéro du club dans l'API FFF (cl_no, différent du numéro d'affiliation)
alter table public.club_settings
  add column fff_club_no integer check (fff_club_no is null or fff_club_no > 0);
update public.club_settings set fff_club_no = 7640 where id = 1;

-- Équipe FFF correspondante : « SEM-1 » = catégorie Seniors masculins, équipe n° 1
alter table public.teams
  add column fff_key text check (fff_key is null or fff_key ~ '^[A-Z0-9]{2,6}-[0-9]{1,2}$');
create unique index teams_fff_key_key on public.teams (fff_key) where fff_key is not null;

-- Match FFF correspondant (ma_no) et date de la dernière synchronisation
alter table public.matches
  add column fff_ma_no bigint,
  add column fff_synced_at timestamptz;
create unique index matches_fff_ma_no_key on public.matches (fff_ma_no) where fff_ma_no is not null;

comment on column public.teams.fff_key is 'Équipe FFF liée (category_code-code), ex. SEM-1.';
comment on column public.matches.fff_ma_no is 'Identifiant du match dans l''API FFF : sert à mettre à jour horaires et scores.';
