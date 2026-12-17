-- Tests : choix du vestiaire des idées (tous les comptes actifs).
-- Lancement : supabase test db (base locale, via GitHub Actions).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(11);

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-a000-000000000091', 'a@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-000000000092', 'b@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-000000000093', 'c@test.local', 'authenticated', 'authenticated');
update profiles set role = 'dirigeant' where id in ('00000000-0000-4000-a000-000000000091', '00000000-0000-4000-a000-000000000092');

create function pg_temp.login_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  select set_config('role', 'authenticated', true);
$$;

select pg_temp.login_as('00000000-0000-4000-a000-000000000091');
select lives_ok($$ insert into idea_wishlists (picks) values ('["convocations"]') $$, 'un dirigeant garde ses choix');

select pg_temp.login_as('00000000-0000-4000-a000-000000000092');
select is((select count(*)::int from idea_wishlists), 0, 'personne ne les voit avant l''envoi');

select pg_temp.login_as('00000000-0000-4000-a000-000000000091');
select lives_ok($$ update idea_wishlists set sent_at = now() where profile_id = '00000000-0000-4000-a000-000000000091' $$, 'il les envoie');

select pg_temp.login_as('00000000-0000-4000-a000-000000000092');
select is((select count(*)::int from idea_wishlists), 1, 'les autres dirigeants les voient');
update idea_wishlists set picks = '[]';
select is((select picks ->> 0 from idea_wishlists), 'convocations', 'sans pouvoir les changer');

select pg_temp.login_as('00000000-0000-4000-a000-000000000093');
select is((select count(*)::int from idea_wishlists), 0, 'un simple membre ne voit pas le onze des autres');
select lives_ok($$ insert into idea_wishlists (picks, sent_at) values ('["actus"]', now()) $$, 'mais il compose et envoie le sien');
select is((select count(*)::int from idea_wishlists), 1, 'et ne voit que lui');

select pg_temp.login_as('00000000-0000-4000-a000-000000000092');
select is((select count(*)::int from idea_wishlists), 2, 'les dirigeants reçoivent tous les onze envoyés');

reset role;
update profiles set disabled_at = now() where id = '00000000-0000-4000-a000-000000000093';
select pg_temp.login_as('00000000-0000-4000-a000-000000000093');
select throws_ok($$ update idea_wishlists set picks = '[]' $$, '42501', null, 'un compte suspendu est refusé');
select pg_temp.login_as('00000000-0000-4000-a000-000000000092');
select is((select picks ->> 0 from idea_wishlists where profile_id = '00000000-0000-4000-a000-000000000093'), 'actus', 'un compte suspendu ne peut plus rien changer');
reset role;

select * from finish();
rollback;
