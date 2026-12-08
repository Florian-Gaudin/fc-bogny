-- Tests des règles de sécurité (RLS) : comptes, rôles, invitations, équipes, matchs.
-- Lancement : supabase test db (base locale, via GitHub Actions).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(27);

-- ---------------------------------------------------------------------------
-- Préparation : 4 comptes fictifs (le premier devient président via la config)
-- ---------------------------------------------------------------------------
insert into app_private.config values ('president_email', 'pres@test.local');
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-a000-000000000001', 'Pres@Test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-000000000002', 'dir@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-000000000003', 'joueur@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-000000000004', 'supp@test.local', 'authenticated', 'authenticated');

select is((select role from profiles where id = '00000000-0000-4000-a000-000000000001'), 'president'::app_role,
  'le compte dont l''e-mail est configuré devient président');
select is((select role from profiles where id = '00000000-0000-4000-a000-000000000002'), 'supporter'::app_role,
  'un nouveau compte est supporter par défaut');

update profiles set role = 'dirigeant' where id = '00000000-0000-4000-a000-000000000002';
update profiles set role = 'joueur' where id = '00000000-0000-4000-a000-000000000003';

create function pg_temp.login_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  select set_config('role', 'authenticated', true);
$$;
create function pg_temp.login_anon() returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  select set_config('role', 'anon', true);
$$;

-- ---------------------------------------------------------------------------
-- Joueur
-- ---------------------------------------------------------------------------
select pg_temp.login_as('00000000-0000-4000-a000-000000000003');

select throws_ok($$ update profiles set role = 'dirigeant' where id = '00000000-0000-4000-a000-000000000003' $$,
  '42501', 'Seul le président peut changer un rôle', 'un joueur ne change pas son rôle');
select throws_ok($$ insert into matches (team_id, opponent, kickoff_at, season)
  values ((select id from teams limit 1), 'X', now() + interval '1 day', '2026-2027') $$,
  '42501', null, 'un joueur ne crée pas de match');
select is((select count(*)::int from profiles), 1, 'un joueur ne voit que son propre profil');
select throws_ok($$ select * from club_members() $$, '42501', 'Réservé aux dirigeants', 'un joueur ne lit pas la liste des membres');
select is((select count(*)::int from invitations), 0, 'un joueur ne voit aucune invitation');
select lives_ok($$ update profiles set first_name = 'Jo' where id = '00000000-0000-4000-a000-000000000003' $$,
  'un joueur modifie son propre prénom');
update profiles set first_name = 'Pirate' where id = '00000000-0000-4000-a000-000000000002';
select is((select first_name from profiles where id = '00000000-0000-4000-a000-000000000003'), 'Jo', 'le prénom est bien enregistré');
reset role;
select isnt((select first_name from profiles where id = '00000000-0000-4000-a000-000000000002'), 'Pirate',
  'un joueur ne modifie pas le profil d''un autre');

-- ---------------------------------------------------------------------------
-- Dirigeant
-- ---------------------------------------------------------------------------
select pg_temp.login_as('00000000-0000-4000-a000-000000000002');

select lives_ok($$ insert into matches (team_id, opponent, kickoff_at, season)
  values ((select id from teams limit 1), 'TEST RLS', now() + interval '1 day', '2026-2027') $$,
  'un dirigeant crée un match');
select is((select count(*)::int from profiles), 4, 'un dirigeant voit tous les profils');
select is((select count(*)::int from club_members()), 4, 'un dirigeant lit la liste des membres avec e-mails');
select throws_ok($$ insert into invitations (role) values ('dirigeant') $$, '42501', null,
  'un dirigeant ne crée pas d''invitation dirigeant');
select lives_ok($$ insert into invitations (token, role, max_uses) values ('11111111-1111-4111-8111-111111111111', 'joueur', 1) $$,
  'un dirigeant crée une invitation joueur');
select throws_ok($$ update profiles set role = 'president' where id = '00000000-0000-4000-a000-000000000002' $$,
  '42501', 'Seul le président peut changer un rôle', 'un dirigeant ne se promeut pas');
update club_settings set name = 'Pirate FC' where id = 1;
reset role;
select isnt((select name from club_settings where id = 1), 'Pirate FC', 'un dirigeant ne modifie pas les réglages du club');

-- ---------------------------------------------------------------------------
-- Visiteur sans compte
-- ---------------------------------------------------------------------------
select pg_temp.login_anon();

select is((select is_valid from invitation_preview('11111111-1111-4111-8111-111111111111')), true,
  'un visiteur voit l''aperçu d''une invitation valide');
select is((select count(*)::int from matches where opponent = 'TEST RLS'), 1, 'un visiteur lit le calendrier');
select throws_ok($$ insert into matches (team_id, opponent, kickoff_at, season)
  values ((select id from teams limit 1), 'Y', now(), '2026-2027') $$, '42501', null, 'un visiteur ne crée pas de match');
select throws_ok($$ select * from profiles $$, '42501', null, 'un visiteur ne lit pas les profils');
select throws_ok($$ select accept_invitation('11111111-1111-4111-8111-111111111111') $$, '42501', null,
  'un visiteur ne peut pas accepter une invitation');
reset role;

-- ---------------------------------------------------------------------------
-- Supporter qui accepte une invitation joueur
-- ---------------------------------------------------------------------------
select pg_temp.login_as('00000000-0000-4000-a000-000000000004');

select is(accept_invitation('11111111-1111-4111-8111-111111111111'), 'joueur'::app_role, 'l''invitation donne le rôle joueur');
select throws_ok($$ select accept_invitation('11111111-1111-4111-8111-111111111111') $$, '22023', null,
  'une invitation à usage unique ne resert pas');
reset role;

-- ---------------------------------------------------------------------------
-- Président
-- ---------------------------------------------------------------------------
select pg_temp.login_as('00000000-0000-4000-a000-000000000001');

select throws_ok($$ update profiles set role = 'dirigeant' where id = '00000000-0000-4000-a000-000000000001' $$,
  '23514', 'Le club doit garder au moins un président', 'le dernier président ne peut pas être rétrogradé');
select lives_ok($$ update profiles set role = 'dirigeant' where id = '00000000-0000-4000-a000-000000000003' $$,
  'le président change le rôle d''un membre');
select lives_ok($$ update club_settings set short_name = 'FC Bogny' where id = 1 $$, 'le président modifie les réglages du club');
reset role;

select * from finish();
rollback;
