import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import type { Tables } from '../../lib/database.types'

export type MatchWithTeam = Tables<'matches'> & { team: Pick<Tables<'teams'>, 'id' | 'name'> | null }

/** Durée pendant laquelle un match reste affiché sur l'accueil après le coup d'envoi. */
export const MATCH_DISPLAY_WINDOW_MS = 2.5 * 60 * 60 * 1000

/** Nombre de matchs à venir proposés dans le carrousel de l'accueil. */
export const UPCOMING_LIMIT = 6

export async function fetchUpcomingMatches(limit = UPCOMING_LIMIT, now: Date = new Date()): Promise<MatchWithTeam[]> {
  if (!supabase) return []
  const since = new Date(now.getTime() - MATCH_DISPLAY_WINDOW_MS).toISOString()
  const { data, error } = await supabase
    .from('matches')
    .select('*, team:teams(id, name)')
    .gte('kickoff_at', since)
    .eq('status', 'prevu')
    .order('kickoff_at', { ascending: true })
    .limit(limit)
  if (error) throw error
  return data
}

export function useUpcomingMatches() {
  return useQuery({
    queryKey: ['matches', 'upcoming'],
    queryFn: () => fetchUpcomingMatches(),
    staleTime: 1000 * 60 * 5,
  })
}
