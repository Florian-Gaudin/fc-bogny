/**
 * Synchronisation FFF : enchaînement commun à l'écran d'administration et à la mise à jour automatique.
 */
import type { Json } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'
import { fetchAllMatches, fetchTeams, type Team } from '../admin/api'
import { fetchFffClubNo, fetchFffMatches, fetchFffStanding, fetchFffTeams, limiter, syncWindow, type SyncScope } from './api'
import {
  activeCompetitions,
  championshipOf,
  fffTeamKey,
  incomingToRow,
  planSync,
  toIncoming,
  toStanding,
  type ExistingMatch,
  type FffTeam,
  type SyncPlan,
} from './fff'

/** Délai entre deux mises à jour automatiques. */
export const AUTO_SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000

function client() {
  if (!supabase) throw new Error('Supabase non configuré')
  return supabase
}

/** Équipes FFF reliées à une équipe de l'app. */
export function linkedFffTeams(fffTeams: FffTeam[], teams: Team[]): FffTeam[] {
  const keys = new Set(teams.map((t) => t.fff_key).filter(Boolean))
  return fffTeams.filter((t) => keys.has(fffTeamKey(t)))
}

/**
 * Période proposée : toute la saison tant qu'aucun match n'a été importé de la FFF (premier import, avec l'historique) ;
 * ensuite, les semaines autour d'aujourd'hui suffisent et la lecture est bien plus rapide.
 */
export function defaultScope(existing: ExistingMatch[]): SyncScope {
  return existing.some((m) => m.fff_ma_no !== null) ? 'recent' : 'saison'
}

export async function computeMatchPlan(
  club: number,
  fffTeams: FffTeam[],
  teams: Team[],
  existing: ExistingMatch[],
  scope: SyncScope = 'saison',
  onProgress?: (done: number, total: number) => void,
): Promise<SyncPlan> {
  const competitions = activeCompetitions(linkedFffTeams(fffTeams, teams)).map((c) => c.cp_no)
  const { matches } = await fetchFffMatches(competitions, syncWindow(new Date(), scope), onProgress)
  const teamIdByKey = new Map(teams.filter((t) => t.fff_key).map((t) => [t.fff_key as string, t.id]))
  const incoming = matches.map((m) => toIncoming(m, club, teamIdByKey)).filter((m) => m !== null)
  return planSync(incoming, existing)
}

export async function applyMatchPlan(plan: SyncPlan): Promise<{ created: number; updated: number }> {
  const db = client()
  const now = new Date().toISOString()
  if (plan.creates.length) {
    const { error } = await db.from('matches').insert(plan.creates.map((m) => incomingToRow(m, now)))
    if (error) throw error
  }
  for (const u of plan.updates) {
    const row = { ...incomingToRow(u.incoming, now), ...(u.meeting_at !== undefined ? { meeting_at: u.meeting_at } : {}) }
    const { error } = await db.from('matches').update(row).eq('id', u.id)
    if (error) throw error
  }
  return { created: plan.creates.length, updated: plan.updates.length }
}

/** Met à jour le classement de chaque équipe reliée ; renvoie le nombre de classements enregistrés. */
export async function refreshStandings(club: number, fffTeams: FffTeam[], teams: Team[]): Promise<number> {
  const db = client()
  const run = limiter(4)
  // Lecture des classements en parallèle, puis enregistrement un par un
  const read = await Promise.all(
    linkedFffTeams(fffTeams, teams).map(async (fff) => {
      const team = teams.find((t) => t.fff_key === fffTeamKey(fff))
      const champ = championshipOf(fff)
      if (!team || !champ) return null
      const lines = await run(() => fetchFffStanding(champ.cp_no, champ.phase, champ.poule))
      return { fff, team, champ, lines }
    }),
  )
  let done = 0
  for (const entry of read) {
    if (!entry || entry.lines.length === 0) continue
    const { fff, team, champ, lines } = entry
    const s = toStanding(lines, club, fffTeamKey(fff))
    const { error } = await db.from('standings').upsert({
      team_id: team.id,
      competition: champ.name,
      poule: s.poule,
      matchday: s.matchday,
      standings_date: s.date,
      rows: s.rows as unknown as Json,
      synced_at: new Date().toISOString(),
    })
    if (error) throw error
    done++
  }
  return done
}

export interface SyncRun {
  automatic: boolean
  created_count?: number
  updated_count?: number
  standings_count?: number
  error?: string | null
}

export async function recordRun(run: SyncRun): Promise<void> {
  // Le journal n'est qu'une aide : son échec ne doit pas faire échouer la synchronisation
  await supabase?.from('fff_sync_runs').insert({ ...run, error: run.error?.slice(0, 500) ?? null })
}

export async function lastRun(): Promise<{ ran_at: string; automatic: boolean; error: string | null } | null> {
  if (!supabase) return null
  const { data } = await supabase
    .from('fff_sync_runs')
    .select('ran_at, automatic, error')
    .order('ran_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  return data ?? null
}

/**
 * Mise à jour complète sans intervention : horaires, scores et classements des équipes déjà reliées.
 * Les équipes non reliées sont ignorées (elles se relient depuis l'écran d'administration).
 */
export async function runAutoSync(): Promise<{ created: number; updated: number; standings: number } | null> {
  const club = await fetchFffClubNo()
  if (!club) return null
  const teams = await fetchTeams()
  if (!teams.some((t) => t.fff_key)) return null
  try {
    const fffTeams = await fetchFffTeams(club)
    const existing = await fetchAllMatches()
    const plan = await computeMatchPlan(club, fffTeams, teams, existing, 'recent')
    const { created, updated } = await applyMatchPlan(plan)
    const standings = await refreshStandings(club, fffTeams, teams)
    await recordRun({ automatic: true, created_count: created, updated_count: updated, standings_count: standings })
    return { created, updated, standings }
  } catch (err) {
    await recordRun({ automatic: true, error: err instanceof Error ? err.message : String(err) })
    throw err
  }
}
