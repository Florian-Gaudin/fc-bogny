-- Tests : comptes préparés, photos de profil, message de bienvenue.
-- Lancement : supabase test db (base locale, via GitHub Actions).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(12);

insert into app_private.prepared_accounts (email, role, first_name, photo)
values ('futur@test.local', 'president', 'Camille', 'data:image/webp;base64,AAAA');
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-a000-000000000041', 'Futur@Test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-000000000042', 'autre@test.local', 'authenticated', 'authenticated');

select is((select role from profiles where id = '00000000-0000-4000-a000-000000000041'), 'president'::app_role, 'le rôle préparé est appliqué');
select is((select first_name from profiles where id = '00000000-0000-4000-a000-000000000041'), 'Camille', 'le prénom préparé est appliqué');
select is((select image from profile_photos where profile_id = '00000000-0000-4000-a000-000000000041'), 'data:image/webp;base64,AAAA', 'la photo préparée est appliquée');
select ok((select applied_at is not null and photo is null from app_private.prepared_accounts where email = 'futur@test.local'), 'le compte préparé ne sert qu''une fois');
select is((select role from profiles where id = '00000000-0000-4000-a000-000000000042'), 'supporter'::app_role, 'une autre adresse reste supporter');

create function pg_temp.login_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  select set_config('role', 'authenticated', true);
$$;

-- Simple membre
select pg_temp.login_as('00000000-0000-4000-a000-000000000042');
select throws_ok($$ select * from app_private.prepared_accounts $$, '42501', null, 'les comptes préparés sont illisibles via l''API');
select is((select count(*)::int from profile_photos), 0, 'un membre ne voit pas la photo d''un autre');
select lives_ok($$ insert into profile_photos (image) values ('data:image/jpeg;base64,BBBB') $$, 'un membre ajoute sa photo');
select throws_ok($$ insert into profile_photos (profile_id, image) values ('00000000-0000-4000-a000-000000000041', 'data:image/jpeg;base64,BBBB') $$,
  '42501', null, 'pas celle d''un autre');
select throws_ok($$ update profile_photos set image = 'https://exemple.fr/pistage.png' $$, '23514', null, 'seule une image intégrée est acceptée');
select lives_ok($$ update profiles set welcomed_at = now() where id = '00000000-0000-4000-a000-000000000042' $$, 'le message de bienvenue se ferme');

-- Président : voit les photos des membres
select pg_temp.login_as('00000000-0000-4000-a000-000000000041');
select is((select count(*)::int from profile_photos), 2, 'le président voit les photos');
reset role;

select * from finish();
rollback;
