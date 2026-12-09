-- Écusson de l'adversaire (image publique fournie par la FFF), affiché sur l'affiche du match
alter table public.matches
  add column opponent_logo text
  constraint matches_opponent_logo_https check (opponent_logo is null or (opponent_logo ~ '^https://' and char_length(opponent_logo) <= 300));

comment on column public.matches.opponent_logo is 'Adresse https de l''écusson de l''adversaire (source : FFF). Null : initiales affichées.';
