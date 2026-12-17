-- Tests : carte de membre (numéro, validité pour la saison, vérification du QR code).
-- Lancement : supabase test db (base locale, via GitHub Actions).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(12);

insert into app_private.prepared_accounts (email, role, member_number) values
  ('futur@test.local', 'president', 1), ('bis@test.local', 'dirigeant', 1);
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-a000-000000000051', 'futur@test.local', 'authenticated', 'authenticated');
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-a000-000000000052', 'bis@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-000000000053', 'membre@test.local', 'authenticated', 'authenticated');

select is((select member_number from member_cards where profile_id = '00000000-0000-4000-a000-000000000051'), 1, 'le numéro réservé est attribué');
select isnt((select member_number from member_cards where profile_id = '00000000-0000-4000-a000-000000000052'), 1, 'un numéro déjà pris ne bloque pas la création du compte');
select is((select valid_season from member_cards where profile_id = '00000000-0000-4000-a000-000000000051'), season_for(now()), 'la carte d''un compte préparé est valide');
select is((select valid_season from member_cards where profile_id = '00000000-0000-4000-a000-000000000053'), null, 'une nouvelle carte attend la validation');

create function pg_temp.login_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  select set_config('role', 'authenticated', true);
$$;
create temp table jetons as select profile_id, token from member_cards;
grant select on jetons to authenticated;

-- Simple membre
select pg_temp.login_as('00000000-0000-4000-a000-000000000053');
select is((select count(*)::int from member_cards), 1, 'un membre ne voit que sa carte');
update member_cards set valid_season = season_for(now()) where profile_id = '00000000-0000-4000-a000-000000000053';
select is((select valid_season from member_cards), null, 'un membre ne valide pas sa propre carte');
select throws_ok($$ update member_cards set member_number = 7 $$, '42501', null, 'le numéro ne se change pas');
select throws_ok($$ select * from verify_member_card((select token from jetons limit 1)) $$, '42501', null, 'la vérification est réservée aux dirigeants');

-- Dirigeant
select pg_temp.login_as('00000000-0000-4000-a000-000000000052');
select is((select is_valid from verify_member_card((select token from jetons where profile_id = '00000000-0000-4000-a000-000000000053'))), false, 'la carte n''est pas encore valide');
select throws_ok($$ update member_cards set valid_season = '2050-2051' where profile_id = '00000000-0000-4000-a000-000000000053' $$,
  '42501', null, 'on ne valide que la saison en cours');
update member_cards set valid_season = season_for(now()) where profile_id = '00000000-0000-4000-a000-000000000053';
select is((select is_valid from verify_member_card((select token from jetons where profile_id = '00000000-0000-4000-a000-000000000053'))), true, 'le dirigeant valide la carte');
select is((select count(*)::int from verify_member_card(gen_random_uuid())), 0, 'un QR code inconnu ne renvoie rien');
reset role;

select * from finish();
rollback;
