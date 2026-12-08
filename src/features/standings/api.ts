import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import type { StandingRow } from '../fff/fff'

export interface TeamStanding {
  team_id: number
  teamName: string
  sortOrder: number
  competition: string
  poule: string | null
  matchday: number | null
  standings_date: string | null
  synced_at: string
  rows: StandingRow[]
}

export async function fetchStandings(): Promise<TeamStanding[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('standings')
    .select('team_id, competition, poule, matchday, standings_date, synced_at, rows, team:teams(name, sort_order)')
  if (error) throw error
  return data
    .map((s) => ({
      team_id: s.team_id,
      teamName: s.team?.name ?? '',
      sortOrder: s.team?.sort_order ?? 0,
      competition: s.competition,
      poule: s.poule,
      matchday: s.matchday,
      standings_date: s.standings_date,
      synced_at: s.synced_at,
      rows: (Array.isArray(s.rows) ? s.rows : []) as unknown as StandingRow[],
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder)
}

export function useStandings() {
  return useQuery({ queryKey: ['standings'], queryFn: fetchStandings, staleTime: 1000 * 60 * 30 })
}

/** Ligne du club dans un classement. */
export function clubRow(s: TeamStanding): StandingRow | undefined {
  return s.rows.find((r) => r.isClub)
}
