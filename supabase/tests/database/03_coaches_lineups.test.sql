-- Tests des règles de sécurité : rôle coach, équipes confiées, compos et effectifs partagés.
-- Lancement : supabase test db (base locale, via GitHub Actions).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(14);

insert into app_private.config values ('president_email', 'pres@test.local');
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-a000-000000000021', 'pres@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-000000000022', 'dir@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-000000000023', 'coach@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-000000000024', 'supp@test.local', 'authenticated', 'authenticated');
update profiles set role = 'dirigeant' where id = '00000000-0000-4000-a000-000000000022';
insert into teams (name, category) values ('Équipe test A', 'Seniors'), ('Équipe test B', 'Seniors');

create function pg_temp.login_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  select set_config('role', 'authenticated', true);
$$;
create function pg_temp.team(n text) returns bigint language sql as $$ select id from public.teams where name = n $$;

-- Dirigeant : nomme un coach et lui confie l'équipe A, sans pouvoir aller plus haut
select pg_temp.login_as('00000000-0000-4000-a000-000000000022');
select lives_ok($$ select set_member_role('00000000-0000-4000-a000-000000000023', 'coach') $$, 'un dirigeant nomme un coach');
select lives_ok($$ insert into team_coaches (team_id, profile_id) values (pg_temp.team('Équipe test A'), '00000000-0000-4000-a000-000000000023') $$,
  'un dirigeant confie une équipe à un coach');
select throws_ok($$ select set_member_role('00000000-0000-4000-a000-000000000023', 'dirigeant') $$, '42501', null,
  'un dirigeant ne nomme pas de dirigeant');
select throws_ok($$ select set_member_role('00000000-0000-4000-a000-000000000021', 'joueur') $$, '42501', null,
  'un dirigeant ne touche pas au président');
select throws_ok($$ insert into team_coaches (team_id, profile_id) values (pg_temp.team('Équipe test B'), '00000000-0000-4000-a000-000000000024') $$,
  '42501', null, 'une équipe ne se confie qu''à un coach');

-- Coach : son équipe seulement
select pg_temp.login_as('00000000-0000-4000-a000-000000000023');
select lives_ok($$ insert into lineups (team_id, name, formation) values (pg_temp.team('Équipe test A'), 'Samedi', '4-4-2') $$,
  'le coach crée une compo pour son équipe');
select lives_ok($$ insert into team_rosters (team_id, players) values (pg_temp.team('Équipe test A'), '[{"id":"a","name":"Dupont","number":9}]') $$,
  'le coach saisit l''effectif de son équipe');
select throws_ok($$ insert into lineups (team_id, name, formation) values (pg_temp.team('Équipe test B'), 'Intrus', '4-4-2') $$,
  '42501', null, 'le coach ne crée pas de compo pour une autre équipe');
select throws_ok($$ insert into team_coaches (team_id, profile_id) values (pg_temp.team('Équipe test B'), '00000000-0000-4000-a000-000000000023') $$,
  '42501', null, 'le coach ne s''attribue pas d''équipe');
select throws_ok($$ insert into lineups (team_id, name, formation) values (pg_temp.team('Équipe test A'), 'X', '9-9') $$,
  '23514', null, 'une formation doit être valide');

-- Supporter : rien
select pg_temp.login_as('00000000-0000-4000-a000-000000000024');
select is((select count(*)::int from lineups), 0, 'un supporter ne voit aucune compo');
select is((select count(*)::int from team_rosters), 0, 'un supporter ne voit aucun effectif');

-- Président : tout
select pg_temp.login_as('00000000-0000-4000-a000-000000000021');
select is((select count(*)::int from lineups where name = 'Samedi'), 1, 'le président voit les compos des coachs');

-- Plus coach : plus d'accès
select pg_temp.login_as('00000000-0000-4000-a000-000000000022');
select set_member_role('00000000-0000-4000-a000-000000000023', 'joueur');
select pg_temp.login_as('00000000-0000-4000-a000-000000000023');
select is((select count(*)::int from lineups), 0, 'redevenu joueur, l''ancien coach ne voit plus les compos');
reset role;

select * from finish();
rollback;
