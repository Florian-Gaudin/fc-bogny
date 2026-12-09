-- Tests des règles de sécurité : réglages du club et logo (stockage).
-- Lancement : supabase test db (base locale, via GitHub Actions).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(9);

insert into app_private.config values ('president_email', 'pres@test.local');
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-a000-000000000011', 'pres@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-000000000012', 'dir@test.local', 'authenticated', 'authenticated');
update profiles set role = 'dirigeant' where id = '00000000-0000-4000-a000-000000000012';

create function pg_temp.login_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  select set_config('role', 'authenticated', true);
$$;
create function pg_temp.login_anon() returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  select set_config('role', 'anon', true);
$$;

-- Visiteur : lit les réglages, ne dépose rien
select pg_temp.login_anon();
select is((select count(*)::int from club_settings), 1, 'un visiteur lit les réglages du club');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('club', 'logo/anon.png') $$,
  '42501', null, 'un visiteur ne dépose pas de logo');

-- Dirigeant : ni réglages ni logo
select pg_temp.login_as('00000000-0000-4000-a000-000000000012');
update club_settings set short_name = 'Pirate' where id = 1;
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('club', 'logo/dir.png') $$,
  '42501', null, 'un dirigeant ne dépose pas de logo');
reset role;
select isnt((select short_name from club_settings where id = 1), 'Pirate', 'un dirigeant ne modifie pas les réglages');

-- Président : réglages et logo, dans les règles
select pg_temp.login_as('00000000-0000-4000-a000-000000000011');
select lives_ok($$ update club_settings set primary_color = '#1E6BFF' where id = 1 $$, 'le président change les couleurs');
select lives_ok($$ insert into storage.objects (bucket_id, name) values ('club', 'logo/1765000000000.webp') $$,
  'le président dépose un logo');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('club', 'ailleurs/x.svg') $$,
  '42501', null, 'un fichier hors du dossier logo (ou en SVG) est refusé');
select throws_ok($$ update club_settings set primary_color = 'rouge' where id = 1 $$,
  '23514', null, 'une couleur doit être au format #RRGGBB');
select throws_ok($$ update club_settings set logo_path = '../secret.png' where id = 1 $$,
  '23514', null, 'le chemin du logo est contrôlé');
reset role;

select * from finish();
rollback;
