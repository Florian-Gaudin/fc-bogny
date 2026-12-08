import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import type { Tables } from '../../lib/database.types'

export type MatchWithTeam = Tables<'matches'> & { team: Pick<Tables<'teams'>, 'id' | 'name'> | null }

/** Durée pendant laquelle un match reste « en cours » sur l'accueil après le coup d'envoi. */
export const MATCH_DISPLAY_WINDOW_MS = 2.5 * 60 * 60 * 1000

export async function fetchNextMatch(now: Date = new Date()): Promise<MatchWithTeam | null> {
  if (!supabase) return null
  const since = new Date(now.getTime() - MATCH_DISPLAY_WINDOW_MS).toISOString()
  const { data, error } = await supabase
    .from('matches')
    .select('*, team:teams(id, name)')
    .gte('kickoff_at', since)
    .eq('status', 'prevu')
    .order('kickoff_at', { ascending: true })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data
}

export function useNextMatch() {
  return useQuery({
    queryKey: ['matches', 'next'],
    queryFn: () => fetchNextMatch(),
    staleTime: 1000 * 60 * 5,
  })
}
