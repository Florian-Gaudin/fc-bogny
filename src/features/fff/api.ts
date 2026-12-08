import { toParisInputs } from '../../lib/dates'
import { seasonFor } from '../../lib/season'
import { supabase } from '../../lib/supabase'
import {
  FFF_PAGE_SIZE,
  fffMatchesUrl,
  fffStandingsUrl,
  fffTeamsUrl,
  isFffMatch,
  isFffStandingLine,
  isFffTeam,
  type FffMatch,
  type FffStandingLine,
  type FffTeam,
} from './fff'

/** L'API FFF a refusé l'appel depuis l'app (blocage navigateur ou anti-robots) : passer au copier-coller. */
export class FffUnavailableError extends Error {
  readonly reason: string
  constructor(reason: string) {
    super('API FFF indisponible depuis l’app')
    this.reason = reason
  }
}

async function getJsonList(url: string): Promise<unknown[]> {
  let res: Response
  try {
    res = await fetch(url, { headers: { Accept: 'application/json' } })
  } catch {
    throw new FffUnavailableError('appel bloqué par le navigateur')
  }
  if (!res.ok) throw new FffUnavailableError(`réponse ${res.status}`)
  if (!(res.headers.get('content-type') ?? '').includes('json')) throw new FffUnavailableError('réponse non JSON')
  const data: unknown = await res.json()
  if (Array.isArray(data)) return data
  const members = (data as Record<string, unknown> | null)?.['hydra:member']
  return Array.isArray(members) ? members : []
}

export async function fetchFffTeams(clubNo: number): Promise<FffTeam[]> {
  return (await getJsonList(fffTeamsUrl(clubNo))).filter(isFffTeam)
}

/** Fenêtre de synchronisation : depuis le début de la saison (historique, scores) jusqu'à 4 mois en avant. */
export function syncWindow(now = new Date()): { after: string; before: string } {
  const start = Number(seasonFor(now).slice(0, 4))
  const before = toParisInputs(new Date(now.getTime() + 120 * 86_400_000)).date
  return { after: `${start}-07-01`, before }
}

const MAX_PAGES = 25

export async function fetchFffMatches(
  competitions: number[],
  window: { after: string; before: string },
  onProgress?: (done: number, total: number) => void,
): Promise<FffMatch[]> {
  const all: FffMatch[] = []
  let done = 0
  for (const cp of competitions) {
    for (let page = 1; page <= MAX_PAGES; page++) {
      const items = await getJsonList(fffMatchesUrl(cp, window.after, window.before, page))
      all.push(...items.filter(isFffMatch))
      if (items.length < FFF_PAGE_SIZE) break
    }
    onProgress?.(++done, competitions.length)
  }
  return all
}

/** Numéro du club dans l'API FFF, enregistré dans les réglages du club. */
export async function fetchFffClubNo(): Promise<number | null> {
  if (!supabase) return null
  const { data, error } = await supabase.from('club_settings').select('fff_club_no').eq('id', 1).maybeSingle()
  if (error) throw error
  return data?.fff_club_no ?? null
}

export async function fetchFffStanding(competitionNo: number, phase: number, poule: number): Promise<FffStandingLine[]> {
  return (await getJsonList(fffStandingsUrl(competitionNo, phase, poule))).filter(isFffStandingLine)
}
