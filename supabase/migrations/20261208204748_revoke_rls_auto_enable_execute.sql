-- Fonction créée par Supabase pour l'option « Enable RLS on new tables automatically ».
-- C'est une fonction d'event trigger : elle n'a pas à être appelable via l'API.
-- Conditionnel : la fonction n'existe pas dans une base locale (supabase start).
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;
