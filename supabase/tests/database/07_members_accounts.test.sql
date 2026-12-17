-- Tests : effectifs (fiches, parents, droits des coachs) et gestion des comptes.
-- Lancement : supabase test db (base locale, via GitHub Actions).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(30);

insert into app_private.config values ('president_email', 'pres@test.local') on conflict (key) do update set value = excluded.value;
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-a000-000000000061', 'pres@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-000000000062', 'dir@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-000000000063', 'coach@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-000000000064', 'joueur@test.local', 'authenticated', 'authenticated');
update profiles set role = 'dirigeant' where id = '00000000-0000-4000-a000-000000000062';
update profiles set role = 'coach' where id = '00000000-0000-4000-a000-000000000063';
update profiles set role = 'joueur' where id = '00000000-0000-4000-a000-000000000064';
insert into teams (name, category) values ('Effectif A', 'U13'), ('Effectif B', 'U15');
insert into team_coaches (team_id, profile_id) select id, '00000000-0000-4000-a000-000000000063' from teams where name = 'Effectif A';

create function pg_temp.login_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  select set_config('role', 'authenticated', true);
$$;
create function pg_temp.team(n text) returns bigint language sql as $$ select id from public.teams where name = n $$;

-- Dirigeant
select pg_temp.login_as('00000000-0000-4000-a000-000000000062');
select lives_ok($$ select save_member('00000000-0000-4000-b000-000000000001', '{"first_name":"Léo","last_name":"Martin","birth_year":2014,"phone":"06 12 34 56 78","photo_consent":true}',
  array[pg_temp.team('Effectif A')], '[{"name":"Anne Martin","phone":"0611111111"}]') $$, 'un dirigeant crée une fiche');
select lives_ok($$ select save_member('00000000-0000-4000-b000-000000000002', '{"first_name":"Tom","last_name":"Petit"}', array[pg_temp.team('Effectif B')]) $$, 'et une autre');
select is((select photo_consent_on from members where last_name = 'Martin'), (now() at time zone 'Europe/Paris')::date, 'la date de l''accord photo est notée');
select lives_ok($$ select save_member('00000000-0000-4000-b000-000000000001', '{"shirt_number":9}') $$, 'une modification partielle passe');
select is((select phone || shirt_number from members where last_name = 'Martin'), '06 12 34 56 789', 'sans effacer le reste');
select is((select count(*)::int from member_guardians), 1, 'ni les parents');
select throws_ok($$ select save_member(null, '{"first_name":"Sans nom"}') $$, '23514', null, 'le nom est obligatoire');
select throws_ok($$ insert into members (last_name) values ('Direct') $$, '42501', null, 'pas d''écriture directe');
select is(import_members('[{"data":{"last_name":"Un"},"teams":[]},{"data":{"last_name":"Deux"}}]'), 2, 'un import crée les fiches');

-- Coach : son équipe seulement
select pg_temp.login_as('00000000-0000-4000-a000-000000000063');
select is((select count(*)::int from members), 1, 'le coach ne voit que les joueurs de ses équipes');
select is((select count(*)::int from member_guardians), 1, 'et leurs parents');
select lives_ok($$ select save_member(null, '{"last_name":"Nouveau","kind":"dirigeant"}', array[pg_temp.team('Effectif A')]) $$, 'le coach ajoute un joueur à son équipe');
select is((select kind from members where last_name = 'Nouveau'), 'joueur', 'sans pouvoir choisir un autre type');
select throws_ok($$ select save_member(null, '{"last_name":"Intrus"}', array[pg_temp.team('Effectif B')]) $$, '42501', null, 'pas à une autre équipe');
select throws_ok($$ select save_member('00000000-0000-4000-b000-000000000002', '{"phone":"0600000000"}') $$, '42501', null, 'ni de modifier un joueur d''une autre équipe');
select throws_ok($$ select * from club_accounts() $$, '42501', null, 'le coach ne voit pas les comptes');

-- Joueur : rien, puis sa fiche une fois reliée
select pg_temp.login_as('00000000-0000-4000-a000-000000000064');
select is((select count(*)::int from members), 0, 'un joueur ne voit aucune fiche');
select pg_temp.login_as('00000000-0000-4000-a000-000000000062');
select lives_ok($$ select link_member_account('00000000-0000-4000-b000-000000000002', '00000000-0000-4000-a000-000000000064') $$, 'un dirigeant relie un compte à une fiche');
select throws_ok($$ select link_member_account('00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-000000000064') $$, '23505', null, 'un compte n''a qu''une fiche');
select pg_temp.login_as('00000000-0000-4000-a000-000000000064');
select is((select last_name from members), 'Petit', 'le joueur voit sa propre fiche, et elle seule');

-- Comptes : suspension
select pg_temp.login_as('00000000-0000-4000-a000-000000000062');
select throws_ok($$ select set_account_disabled('00000000-0000-4000-a000-000000000061', true) $$, '42501', null, 'un dirigeant ne suspend pas le président');
select throws_ok($$ select set_account_disabled('00000000-0000-4000-a000-000000000062', true) $$, '42501', null, 'ni lui-même');
select lives_ok($$ select set_account_disabled('00000000-0000-4000-a000-000000000063', true) $$, 'il suspend un coach');
select throws_ok($$ select delete_account('00000000-0000-4000-a000-000000000064') $$, '42501', null, 'il ne supprime pas de compte');
select pg_temp.login_as('00000000-0000-4000-a000-000000000063');
select is((select count(*)::int from members), 0, 'le coach suspendu perd ses accès tout de suite');

-- Président : suppression, la fiche reste
select pg_temp.login_as('00000000-0000-4000-a000-000000000061');
select throws_ok($$ select delete_account('00000000-0000-4000-a000-000000000061') $$, '42501', null, 'le président ne se supprime pas lui-même');
select lives_ok($$ select delete_account('00000000-0000-4000-a000-000000000064') $$, 'le président supprime un compte');
select is((select count(*)::int from club_accounts()), 3, 'le compte n''est plus dans la liste');
select is((select count(*)::int from members where last_name = 'Petit' and profile_id is null), 1, 'la fiche du membre reste, sans compte');
reset role;
select ok((select banned_until > now() + interval '1 year' from auth.users where id = '00000000-0000-4000-a000-000000000063'), 'la connexion du compte suspendu est refusée');

select * from finish();
rollback;
