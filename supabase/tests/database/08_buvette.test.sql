-- Tests : produits de la buvette communs, accès donné compte par compte.
-- Lancement : supabase test db (base locale, via GitHub Actions).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(14);

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-a000-000000000071', 'dir@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-000000000072', 'benevole@test.local', 'authenticated', 'authenticated');
update profiles set role = 'dirigeant' where id = '00000000-0000-4000-a000-000000000071';

create function pg_temp.login_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  select set_config('role', 'authenticated', true);
$$;

select pg_temp.login_as('00000000-0000-4000-a000-000000000071');
select lives_ok($$ insert into buvette_catalog (products) values ('[{"id":"a","name":"Café","priceCents":100}]') $$, 'un dirigeant enregistre les produits');

select pg_temp.login_as('00000000-0000-4000-a000-000000000072');
select is((select count(*)::int from buvette_catalog), 0, 'sans accès, un membre ne les voit pas');
select throws_ok($$ select set_buvette_access('00000000-0000-4000-a000-000000000072', true) $$, '42501', null, 'et ne se donne pas l''accès');
select throws_ok($$ update profiles set buvette_access = true where id = '00000000-0000-4000-a000-000000000072' $$, '42501', null, 'même en direct');

select pg_temp.login_as('00000000-0000-4000-a000-000000000071');
select lives_ok($$ select set_buvette_access('00000000-0000-4000-a000-000000000072', true) $$, 'un dirigeant donne l''accès');

select pg_temp.login_as('00000000-0000-4000-a000-000000000072');
select is((select products -> 0 ->> 'name' from buvette_catalog), 'Café', 'le bénévole voit les mêmes produits');
update buvette_catalog set products = '[]';
select is((select jsonb_array_length(products) from buvette_catalog), 1, 'sans pouvoir changer les prix');

-- Ventes communes
select lives_ok($$ insert into buvette_sales (id, sold_at, day, lines, total_cents, method) values ('vente-0001', now(), current_date, '[{"name":"Café","qty":1}]', 100, 'especes') $$, 'le bénévole enregistre une vente');
select throws_ok($$ insert into buvette_sales (id, sold_at, day, lines, total_cents, method, sold_by) values ('vente-0002', now(), current_date, '[{}]', 100, 'especes', '00000000-0000-4000-a000-000000000071') $$, '42501', null, 'pas au nom d''un autre');
select throws_ok($$ update buvette_sales set total_cents = 1 $$, '42501', null, 'une vente ne se modifie pas');

select pg_temp.login_as('00000000-0000-4000-a000-000000000071');
select is((select total_cents from buvette_sales where id = 'vente-0001'), 100, 'le dirigeant voit la vente du bénévole');
select lives_ok($$ update buvette_sales set cancelled_at = now() where id = 'vente-0001' $$, 'et peut l''annuler');
select lives_ok($$ select set_account_disabled('00000000-0000-4000-a000-000000000072', true) $$, 'son compte est suspendu');
select pg_temp.login_as('00000000-0000-4000-a000-000000000072');
select is((select count(*)::int from buvette_catalog), 0, 'il perd l''accès');
reset role;

select * from finish();
rollback;
