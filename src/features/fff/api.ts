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

export type SyncScope = 'saison' | 'recent'

/**
 * Fenêtre de synchronisation.
 * - « saison » (manuel) : depuis le 1er juillet, pour tout l'historique, jusqu'à 4 mois en avant ;
 * - « recent » (automatique) : 3 semaines en arrière (scores) et 2 mois en avant — rapide, même sur téléphone.
 */
export function syncWindow(now = new Date(), scope: SyncScope = 'saison'): { after: string; before: string } {
  const day = (offsetDays: number) => toParisInputs(new Date(now.getTime() + offsetDays * 86_400_000)).date
  if (scope === 'recent') return { after: day(-21), before: day(60) }
  return { after: `${Number(seasonFor(now).slice(0, 4))}-07-01`, before: day(120) }
}

const MAX_PAGES = 25
/** Compétitions interrogées en même temps. */
const PARALLEL = 3

export async function fetchFffMatches(
  competitions: number[],
  window: { after: string; before: string },
  onProgress?: (done: number, total: number) => void,
): Promise<FffMatch[]> {
  const all: FffMatch[] = []
  let done = 0
  const queue = [...competitions]
  async function worker() {
    for (let cp = queue.shift(); cp !== undefined; cp = queue.shift()) {
      for (let page = 1; page <= MAX_PAGES; page++) {
        const items = await getJsonList(fffMatchesUrl(cp, window.after, window.before, page))
        all.push(...items.filter(isFffMatch))
        if (items.length < FFF_PAGE_SIZE) break
      }
      onProgress?.(++done, competitions.length)
    }
  }
  await Promise.all(Array.from({ length: Math.min(PARALLEL, competitions.length) }, worker))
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
