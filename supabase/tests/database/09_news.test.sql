-- Tests : actualités (publication, exemples, droit à l'image).
-- Lancement : supabase test db (base locale, via GitHub Actions).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(9);

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-a000-000000000081', 'dir@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-000000000082', 'supp@test.local', 'authenticated', 'authenticated');
update profiles set role = 'dirigeant' where id = '00000000-0000-4000-a000-000000000081';

create function pg_temp.login_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  select set_config('role', 'authenticated', true);
$$;

select pg_temp.login_as('00000000-0000-4000-a000-000000000081');
select lives_ok($$ insert into news (title, status, published_at) values ('En ligne', 'publie', now() - interval '1 hour') $$, 'un dirigeant publie');
select lives_ok($$ insert into news (title, status, published_at) values ('Demain', 'publie', now() + interval '1 day') $$, 'ou programme');
select lives_ok($$ insert into news (title) values ('Brouillon') $$, 'ou garde un brouillon');
select lives_ok($$ insert into news (title, status, published_at, is_example) values ('Exemple', 'publie', now() - interval '1 hour', true) $$, 'ou crée un exemple');
select throws_ok($$ insert into news (title, status, published_at, cover_path) values ('Photo', 'publie', now(), '2026/a.jpg') $$, '23514', null,
  'pas de photo publiée sans accord');
select is((select count(*)::int from news), 4, 'le dirigeant voit tout');

select pg_temp.login_as('00000000-0000-4000-a000-000000000082');
select is((select string_agg(title, ',') from news), 'En ligne', 'un membre ne voit que les actus en ligne, sans les exemples');
select throws_ok($$ insert into news (title) values ('Intrus') $$, '42501', null, 'et n''en écrit pas');

select set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true), set_config('role', 'anon', true);
select is((select string_agg(title, ',') from news), 'En ligne', 'un visiteur voit les mêmes');
reset role;

select * from finish();
rollback;
