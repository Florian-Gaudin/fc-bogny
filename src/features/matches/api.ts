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

/** Matchs passés de la saison (les plus récents d'abord), éventuellement pour une équipe. */
export async function fetchPastMatches(now: Date = new Date(), limit = 300): Promise<MatchWithTeam[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('matches')
    .select('*, team:teams(id, name)')
    .lt('kickoff_at', new Date(now.getTime() - MATCH_DISPLAY_WINDOW_MS).toISOString())
    .order('kickoff_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return data
}

export function usePastMatches() {
  return useQuery({ queryKey: ['matches', 'past'], queryFn: () => fetchPastMatches(), staleTime: 1000 * 60 * 10 })
}

/** Tous les matchs à venir (page Matchs), au-delà des 6 du carrousel. */
export function useAllUpcomingMatches() {
  return useQuery({ queryKey: ['matches', 'upcoming', 'all'], queryFn: () => fetchUpcomingMatches(200), staleTime: 1000 * 60 * 5 })
}

export type Outcome = 'V' | 'N' | 'D'

/** Victoire, nul ou défaite du club (null si pas de score). */
export function matchOutcome(m: Pick<MatchWithTeam, 'score_for' | 'score_against'>): Outcome | null {
  if (m.score_for === null || m.score_against === null) return null
  return m.score_for > m.score_against ? 'V' : m.score_for === m.score_against ? 'N' : 'D'
}

export function useUpcomingMatches() {
  return useQuery({
    queryKey: ['matches', 'upcoming'],
    queryFn: () => fetchUpcomingMatches(),
    staleTime: 1000 * 60 * 5,
  })
}
