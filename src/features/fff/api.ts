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

/** Pauses avant chaque nouvel essai : un réseau mobile coupe parfois un appel sur cent. */
const RETRY_DELAYS_MS = [800, 2000]

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function getJsonList(url: string): Promise<unknown[]> {
  let res: Response | null
  for (let attempt = 0; ; attempt++) {
    res = await fetch(url, { headers: { Accept: 'application/json' } }).catch(() => null)
    // Nouvel essai seulement pour une coupure réseau, une surcharge (429) ou une panne du serveur (5xx) ;
    // un refus (403) est respecté tel quel.
    const transient = !res || res.status === 429 || res.status >= 500
    if (!transient || attempt >= RETRY_DELAYS_MS.length) break
    await wait(RETRY_DELAYS_MS[attempt] ?? 1000)
  }
  if (!res) throw new FffUnavailableError('réseau coupé ou appel bloqué')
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

const MAX_PAGES = 40
/** Appels à la FFF en cours en même temps, toutes compétitions confondues. */
const PARALLEL = 6
/** Pages d'une même compétition demandées d'avance (la dernière page n'est connue qu'en la lisant). */
const PAGES_AHEAD = 3

/** Limite le nombre de tâches qui tournent en même temps. */
export function limiter(max: number) {
  let active = 0
  const waiting: (() => void)[] = []
  return async function run<T>(task: () => Promise<T>): Promise<T> {
    while (active >= max) await new Promise<void>((resolve) => waiting.push(resolve))
    active++
    try {
      return await task()
    } finally {
      active--
      waiting.shift()?.()
    }
  }
}

export interface FffMatchesResult {
  matches: FffMatch[]
  /** Compétitions que la FFF n'a pas renvoyées (les autres sont utilisables). */
  failed: number[]
}

/**
 * Lit les matchs des compétitions sur la période.
 * L'API ne sait pas filtrer par club : chaque compétition arrive en entier, par pages de 30.
 */
export async function fetchFffMatches(
  competitions: number[],
  window: { after: string; before: string },
  onProgress?: (done: number, total: number) => void,
): Promise<FffMatchesResult> {
  const run = limiter(PARALLEL)
  const matches: FffMatch[] = []
  const failed: number[] = []
  let done = 0
  let lastError: unknown = null

  async function readCompetition(cp: number) {
    for (let first = 1; first <= MAX_PAGES; first += PAGES_AHEAD) {
      const pages = Array.from({ length: Math.min(PAGES_AHEAD, MAX_PAGES - first + 1) }, (_, i) => first + i)
      const results = await Promise.all(pages.map((p) => run(() => getJsonList(fffMatchesUrl(cp, window.after, window.before, p)))))
      for (const items of results) matches.push(...items.filter(isFffMatch))
      if (results.some((items) => items.length < FFF_PAGE_SIZE)) return
    }
  }

  await Promise.all(
    competitions.map(async (cp) => {
      try {
        await readCompetition(cp)
      } catch (err) {
        failed.push(cp)
        lastError = err
      }
      onProgress?.(++done, competitions.length)
    }),
  )
  // Rien n'a pu être lu : la FFF bloque ou le réseau est coupé
  if (competitions.length > 0 && failed.length === competitions.length) throw lastError
  // Une page peut apparaître deux fois si la FFF modifie la liste pendant la lecture
  const unique = new Map(matches.map((m) => [m.ma_no, m]))
  return { matches: [...unique.values()], failed }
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
