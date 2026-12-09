-- Rôle « coach » : gère les compos des équipes qu'on lui confie (entre joueur et dirigeant)
alter type public.app_role add value if not exists 'coach' before 'dirigeant';
