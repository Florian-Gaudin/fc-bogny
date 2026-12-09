-- Tests des règles de sécurité : favoris de compos propres à chaque compte.
-- Lancement : supabase test db (base locale, via GitHub Actions).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(6);

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-a000-000000000032', 'dir@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-000000000033', 'coach@test.local', 'authenticated', 'authenticated');
update profiles set role = 'dirigeant' where id = '00000000-0000-4000-a000-000000000032';
update profiles set role = 'coach' where id = '00000000-0000-4000-a000-000000000033';
insert into teams (name, category) values ('Équipe fav A', 'Seniors'), ('Équipe fav B', 'Seniors');
insert into team_coaches (team_id, profile_id)
  select id, '00000000-0000-4000-a000-000000000033' from teams where name = 'Équipe fav A';
insert into lineups (team_id, name, formation)
  select id, 'Compo ' || right(name, 1), '4-4-2' from teams where name in ('Équipe fav A', 'Équipe fav B');

create function pg_temp.login_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  select set_config('role', 'authenticated', true);
$$;
create function pg_temp.lineup(n text) returns uuid language sql as $$ select id from public.lineups where name = n $$;

-- Coach : favori sur une compo de son équipe, pas d'une autre
select pg_temp.login_as('00000000-0000-4000-a000-000000000033');
select lives_ok($$ insert into lineup_favorites (lineup_id) values (pg_temp.lineup('Compo A')) $$,
  'le coach met en favori une compo de son équipe');
select throws_ok($$ insert into lineup_favorites (lineup_id) values (pg_temp.lineup('Compo B')) $$,
  '42501', null, 'le coach ne met pas en favori la compo d''une autre équipe');

-- Dirigeant : ne voit pas les favoris du coach, a les siens
select pg_temp.login_as('00000000-0000-4000-a000-000000000032');
select is((select count(*)::int from lineup_favorites), 0, 'les favoris du coach restent les siens');
select lives_ok($$ insert into lineup_favorites (lineup_id) values (pg_temp.lineup('Compo A')) $$,
  'le dirigeant met la même compo en favori pour lui');
delete from lineup_favorites where profile_id = '00000000-0000-4000-a000-000000000033';

-- Le coach garde son favori malgré la tentative du dirigeant
select pg_temp.login_as('00000000-0000-4000-a000-000000000033');
select is((select count(*)::int from lineup_favorites), 1, 'personne ne retire le favori d''un autre');
reset role;

-- La compo supprimée emporte ses favoris
delete from lineups where name = 'Compo A';
select is((select count(*)::int from lineup_favorites), 0, 'supprimer une compo retire ses favoris');

select * from finish();
rollback;
