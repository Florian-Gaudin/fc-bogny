-- Données de démonstration pour une base LOCALE (supabase start / db reset).
-- Jamais appliqué à la base de production. Aucune donnée personnelle réelle.

insert into public.teams (name, category, format, default_competition, sort_order) values
  ('Seniors B', 'Seniors', '11', 'District Ardennes', 2),
  ('U15', 'U15', '11', 'U15 District', 3),
  ('U11', 'U11', '8', 'Plateau U11', 4)
on conflict (name) do nothing;

insert into public.matches (team_id, opponent, is_home, meeting_at, kickoff_at)
select t.id, m.opponent, m.is_home, m.kickoff - interval '75 minutes', m.kickoff
  from (values
    ('Seniors A', 'Équipe Démo A', true,  now() + interval '3 days'),
    ('Seniors A', 'Équipe Démo B', false, now() + interval '10 days'),
    ('Seniors B', 'Équipe Démo C', true,  now() + interval '4 days'),
    ('U15',       'Équipe Démo D', false, now() + interval '5 days')
  ) as m(team, opponent, is_home, kickoff)
  join public.teams t on t.name = m.team;
