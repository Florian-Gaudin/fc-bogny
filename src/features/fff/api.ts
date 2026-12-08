import { toParisInputs } from '../../lib/dates'
import { supabase } from '../../lib/supabase'
import { FFF_PAGE_SIZE, fffMatchesUrl, fffTeamsUrl, isFffMatch, isFffTeam, type FffMatch, type FffTeam } from './fff'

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

/** Fenêtre de synchronisation : 3 semaines en arrière (scores) et 4 mois en avant. */
export function syncWindow(now = new Date()): { after: string; before: string } {
  const after = toParisInputs(new Date(now.getTime() - 21 * 86_400_000)).date
  const before = toParisInputs(new Date(now.getTime() + 120 * 86_400_000)).date
  return { after, before }
}

const MAX_PAGES = 15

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
