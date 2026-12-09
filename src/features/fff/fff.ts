/**
 * Synchronisation du calendrier avec l'API de la FFF (api-dofa.fff.fr).
 * Logique pure : conversion des données FFF en matchs de l'app et calcul des changements.
 * Seules les données de compétition sont reprises (jamais les personnes : arbitres, délégués…).
 */
import { parisDateTimeToDate, toParisInputs } from '../../lib/dates'
import { seasonFor } from '../../lib/season'
import type { Enums } from '../../lib/database.types'

export const FFF_API = 'https://api-dofa.fff.fr'
/** Taille d'une page de résultats de l'API. */
export const FFF_PAGE_SIZE = 30

type MatchStatus = Enums<'match_status'>

/* ---------- Types (sous-ensemble utile des réponses de l'API) ---------- */

export interface FffTeamRef {
  club: { cl_no: number; logo?: string | null }
  category_code: string
  code: number
  short_name: string
}

export interface FffEngagement {
  competition: { cp_no: number; name: string; type?: string }
  phase?: { number?: number | null } | null
  poule?: { stage_number?: number | null } | null
  en_elimine?: string
  en_forf_gene?: string
}

export interface FffTeam extends FffTeamRef {
  category_label?: string
  engagements?: FffEngagement[]
}

export interface FffTerrain {
  te_no?: number
  name?: string | null
  address?: string | null
  zip_code?: string | null
  city?: string | null
}

export interface FffMatch {
  ma_no: number
  competition: { cp_no: number; name: string; type?: string }
  poule_journee?: { number?: number | null; name?: string | null } | null
  /** null pour une équipe exempte ou un adversaire pas encore connu (coupes). */
  home: FffTeamRef | null
  away: FffTeamRef | null
  terrain?: FffTerrain | null
  date: string | null
  time: string | null
  home_score: number | null
  away_score: number | null
  home_is_forfeit?: string | null
  away_is_forfeit?: string | null
  seems_postponed?: string | null
}

/* ---------- Adresses de l'API ---------- */

export function fffTeamsUrl(clubNo: number): string {
  return `${FFF_API}/api/clubs/${clubNo}/equipes.json`
}

export function fffMatchesUrl(competitionNo: number, after: string, before: string, page = 1): string {
  return `${FFF_API}/api/match_entities.json?competition.cp_no=${competitionNo}&ma_dat[after]=${after}&ma_dat[before]=${before}&page=${page}`
}

export function fffStandingsUrl(competitionNo: number, phase: number, poule: number): string {
  return `${FFF_API}/api/compets/${competitionNo}/phases/${phase}/poules/${poule}/classement_journees.json`
}

/* ---------- Équipes ---------- */

/** « SEM-1 » : catégorie + numéro d'équipe dans la catégorie. */
export function fffTeamKey(team: { category_code: string; code: number }): string {
  return `${team.category_code}-${team.code}`
}

const CATEGORY_NAMES: Record<string, string> = {
  SEM: 'Seniors',
  SEF: 'Seniors F',
  VET: 'Vétérans',
  FL: 'Foot loisir',
}

/** Format de jeu selon la catégorie : à 8 jusqu'aux U13, à 11 au-delà. */
export function teamFormat(categoryCode: string): '11' | '8' {
  const age = /^U(\d{1,2})/.exec(categoryCode)
  return age && Number(age[1]) <= 13 ? '8' : '11'
}

export function teamCategory(categoryCode: string): string {
  return categoryCode.startsWith('SE') || categoryCode === 'VET' ? 'Seniors' : (CATEGORY_NAMES[categoryCode] ?? categoryCode)
}

/** Nom proposé pour une équipe FFF : « Seniors A », « U15 B », « Seniors F »… */
export function suggestTeamName(team: { category_code: string; code: number }, teamsInCategory: number): string {
  const base = CATEGORY_NAMES[team.category_code] ?? team.category_code
  const letter = String.fromCharCode(64 + Math.max(1, team.code))
  return teamsInCategory > 1 || team.category_code === 'SEM' ? `${base} ${letter}` : base
}

/** Championnat principal d'une équipe (pour la compétition par défaut). */
export function mainChampionship(team: FffTeam): string | null {
  const ch = team.engagements?.find((e) => e.competition.type === 'CH')
  return ch ? prettifyName(ch.competition.name) : null
}

/** Compétitions encore en cours pour les équipes suivies (hors coupes perdues et forfaits généraux). */
export function activeCompetitions(teams: FffTeam[]): { cp_no: number; name: string }[] {
  const seen = new Map<number, string>()
  for (const t of teams) {
    for (const e of t.engagements ?? []) {
      if (e.en_elimine === 'O' || e.en_forf_gene === 'O') continue
      if (!seen.has(e.competition.cp_no)) seen.set(e.competition.cp_no, prettifyName(e.competition.name))
    }
  }
  return [...seen].map(([cp_no, name]) => ({ cp_no, name }))
}

/* ---------- Mise en forme des noms (l'API écrit tout en majuscules) ---------- */

const ABBREVIATIONS = new Set([
  'AC', 'ACS', 'AFC', 'AJ', 'AS', 'ASC', 'ASPTT', 'CA', 'CO', 'CS', 'CSO', 'ES', 'ESA', 'FC', 'FCO', 'GS', 'JS', 'OFC',
  'RC', 'SA', 'SC', 'SO', 'SR', 'UA', 'UL', 'US', 'USA', 'USC', 'USF', 'USM', 'UF', 'AAS', 'AO', 'CAP', 'EFC',
  'OAM', 'USAG', 'USO', 'ASPV', 'FCSR', 'RCSA', 'JSA', 'ESC', 'USSA', 'AJA', 'OGC', 'SCO', 'SOS', 'AMC', 'ASA', 'FCAD',
  'ASVA', 'CSA', 'ESM', 'ASB', 'USB', 'RSC', 'FCM', 'CSM',
])
const SMALL_WORDS = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'sur', 'sous', 'et', 'en', 'aux', 'au', 'lès'])
/** Abréviations courantes sans voyelle qui ne sont pas des sigles. */
const NOT_ACRONYMS = new Set(['st', 'sts', 'mt', 'gd', 'gds', 'bd', 'fr'])

function capitalize(word: string): string {
  return word.charAt(0).toLocaleUpperCase('fr') + word.slice(1)
}

/** Un morceau de nom, entre deux séparateurs (espace, trait d'union, barre oblique, point). */
function prettifyPart(part: string, first: boolean): string {
  const upper = part.toLocaleUpperCase('fr')
  const lower = part.toLocaleLowerCase('fr')
  if (/\d/.test(part) || ABBREVIATIONS.has(upper)) return upper
  // Sigle sans voyelle : « HFFHRV », « SF » (mais pas « St »)
  if (part.length >= 2 && !/[aeiouyàâäéèêëîïôöùûü]/i.test(part) && !NOT_ACRONYMS.has(lower)) return upper
  // Apostrophe : « l'enna » → « l'Enna »
  const apo = /^([dl])['’](.+)$/.exec(lower)
  if (apo) return `${first ? apo[1]!.toLocaleUpperCase('fr') : apo[1]}'${capitalize(apo[2]!)}`
  return capitalize(lower)
}

/**
 * « MARNAVAL SC » → « Marnaval SC » ; « STADE DE L'ENNA 1 » → « Stade de l'Enna 1 » ;
 * « BALAN U.S. » → « Balan U.S. » ; « VILLE/LUMES » → « Ville/Lumes ».
 */
export function prettifyName(raw: string | null | undefined): string {
  if (!raw) return ''
  const words = raw.trim().replace(/\s+/g, ' ').split(' ')
  return words
    .map((word, index) => {
      const lower = word.toLocaleLowerCase('fr')
      if (index > 0 && SMALL_WORDS.has(lower)) return lower
      // Initiales pointées : « U.S. », « F.C. »
      if (/^(\p{L}\.)+\p{L}?$/u.test(word)) return word.toLocaleUpperCase('fr')
      return word
        .split(/([-/.])/)
        .map((part, i) => (i % 2 === 1 ? part : prettifyPart(part, index === 0 && i === 0)))
        .join('')
    })
    .join(' ')
}

/* ---------- Dates ---------- */

/** « 17H00 » → « 17:00 » ; « 9h30 » → « 09:30 » ; vide → null. */
export function parseFffTime(time: string | null | undefined): string | null {
  const m = /^(\d{1,2})\s*[hH:]\s*(\d{2})?$/.exec((time ?? '').trim())
  if (!m) return null
  const h = Number(m[1])
  const min = m[2] ? Number(m[2]) : 0
  if (h > 23 || min > 59) return null
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`
}

/** Coup d'envoi en heure de Paris ; heure inconnue → 15 h 00 ; date inconnue → null. */
export function fffKickoff(match: Pick<FffMatch, 'date' | 'time'>): Date | null {
  if (!match.date) return null
  const day = match.date.slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null
  return parisDateTimeToDate(day, parseFffTime(match.time) ?? '15:00')
}

/* ---------- Conversion d'un match ---------- */

export interface IncomingMatch {
  fff_ma_no: number
  fffTeamKey: string
  team_id: number | null
  opponent: string
  /** Écusson de l'adversaire (adresse https), si la FFF en a un. */
  opponent_logo: string | null
  is_home: boolean
  kickoff_at: string
  competition: string
  venue_name: string | null
  venue_address: string | null
  status: MatchStatus
  score_for: number | null
  score_against: number | null
  season: string
}

function competitionLabel(m: FffMatch): string {
  const name = prettifyName(m.competition.name)
  const j = m.poule_journee
  if (!j) return name
  if (m.competition.type === 'CH' && j.number) return `${name} · J${j.number}`
  if (j.name && !/^\d+$/.test(j.name)) return `${name} · ${prettifyName(j.name)}`
  return name
}

function venueAddress(t: FffTerrain | null | undefined): string | null {
  if (!t) return null
  const street = prettifyName(t.address)
  const town = [t.zip_code, prettifyName(t.city)].filter(Boolean).join(' ')
  return [street, town].filter(Boolean).join(', ') || null
}

/** Match FFF → match de l'app, vu du club (null si le club ne joue pas ou si la date est inconnue). */
/** Adresse d'écusson exploitable : https seulement, longueur raisonnable. */
export function clubLogo(url: string | null | undefined): string | null {
  return url && /^https:\/\/[^\s"'<>]+$/.test(url) && url.length <= 300 ? url : null
}

export function toIncoming(m: FffMatch, clubNo: number, teamIdByKey: Map<string, number>): IncomingMatch | null {
  // Équipe exempte ou adversaire inconnu : pas un vrai match à afficher
  if (!m.home?.club || !m.away?.club) return null
  const isHome = m.home.club.cl_no === clubNo
  if (!isHome && m.away.club.cl_no !== clubNo) return null
  const kickoff = fffKickoff(m)
  if (!kickoff) return null
  const ours = isHome ? m.home : m.away
  const other = isHome ? m.away : m.home
  const key = fffTeamKey(ours)
  const played = m.home_score !== null && m.away_score !== null
  const forfeit = m.home_is_forfeit === 'O' || m.away_is_forfeit === 'O'
  const status: MatchStatus = played ? 'joue' : forfeit ? 'annule' : m.seems_postponed === 'O' ? 'reporte' : 'prevu'
  return {
    fff_ma_no: m.ma_no,
    fffTeamKey: key,
    team_id: teamIdByKey.get(key) ?? null,
    opponent: prettifyName(other.short_name),
    opponent_logo: clubLogo(other.club.logo),
    is_home: isHome,
    kickoff_at: kickoff.toISOString(),
    competition: competitionLabel(m),
    venue_name: prettifyName(m.terrain?.name) || null,
    venue_address: venueAddress(m.terrain),
    status,
    score_for: played ? (isHome ? m.home_score : m.away_score) : null,
    score_against: played ? (isHome ? m.away_score : m.home_score) : null,
    season: seasonFor(kickoff),
  }
}

/* ---------- Calcul des changements ---------- */

export interface ExistingMatch {
  id: number
  team_id: number
  fff_ma_no: number | null
  kickoff_at: string
  meeting_at: string | null
  opponent: string
  opponent_logo?: string | null
  is_home: boolean
  competition: string | null
  venue_name: string | null
  venue_address: string | null
  status: MatchStatus
  score_for: number | null
  score_against: number | null
}

export interface SyncUpdate {
  id: number
  incoming: IncomingMatch
  changes: string[]
  /** Match saisi à la main reconnu comme ce match FFF : on les relie. */
  linked: boolean
  /** Nouveau rendez-vous si l'horaire change (même écart avant le coup d'envoi). */
  meeting_at: string | null | undefined
}

export interface SyncPlan {
  creates: IncomingMatch[]
  updates: SyncUpdate[]
  unchanged: number
  /** Matchs d'équipes FFF non reliées à une équipe de l'app. */
  unmapped: IncomingMatch[]
}

const sameInstant = (a: string, b: string) => new Date(a).getTime() === new Date(b).getTime()

export function planSync(incoming: IncomingMatch[], existing: ExistingMatch[]): SyncPlan {
  const byFff = new Map(existing.filter((e) => e.fff_ma_no !== null).map((e) => [e.fff_ma_no, e]))
  const manual = existing.filter((e) => e.fff_ma_no === null)
  const usedManual = new Set<number>()
  const plan: SyncPlan = { creates: [], updates: [], unchanged: 0, unmapped: [] }
  const seen = new Set<number>()

  for (let inc of incoming) {
    if (seen.has(inc.fff_ma_no)) continue
    seen.add(inc.fff_ma_no)
    if (inc.team_id === null) {
      plan.unmapped.push(inc)
      continue
    }
    let current = byFff.get(inc.fff_ma_no)
    let linked = false
    if (!current) {
      // Match déjà saisi à la main : même équipe, même jour
      const day = toParisInputs(new Date(inc.kickoff_at)).date
      current = manual.find(
        (e) => !usedManual.has(e.id) && e.team_id === inc.team_id && toParisInputs(new Date(e.kickoff_at)).date === day,
      )
      if (current) {
        usedManual.add(current.id)
        linked = true
      }
    }
    if (!current) {
      plan.creates.push(inc)
      continue
    }
    // Score saisi à la main (amical…) alors que la FFF n'en a pas : on le garde
    if (inc.status === 'prevu' && inc.score_for === null && current.status === 'joue' && current.score_for !== null) {
      inc = { ...inc, status: current.status, score_for: current.score_for, score_against: current.score_against }
    }

    const changes: string[] = []
    if (!sameInstant(current.kickoff_at, inc.kickoff_at)) changes.push('horaire')
    if (current.opponent !== inc.opponent) changes.push('adversaire')
    if (inc.opponent_logo && (current.opponent_logo ?? null) !== inc.opponent_logo) changes.push('écusson')
    if (current.is_home !== inc.is_home) changes.push('domicile / extérieur')
    if ((inc.venue_name ?? null) !== current.venue_name || (inc.venue_address ?? null) !== current.venue_address) {
      if (inc.venue_name) changes.push('lieu')
    }
    if ((current.competition ?? '') !== inc.competition) changes.push('compétition')
    if (current.status !== inc.status) changes.push('statut')
    if (current.score_for !== inc.score_for || current.score_against !== inc.score_against) changes.push('score')

    if (changes.length === 0 && !linked) {
      plan.unchanged++
      continue
    }

    let meeting_at: string | null | undefined
    if (changes.includes('horaire') && current.meeting_at) {
      const delta = new Date(inc.kickoff_at).getTime() - new Date(current.kickoff_at).getTime()
      meeting_at = new Date(new Date(current.meeting_at).getTime() + delta).toISOString()
    }
    plan.updates.push({ id: current.id, incoming: inc, changes, linked, meeting_at })
  }
  return plan
}

/** Ligne à enregistrer pour un match FFF (le lieu n'efface pas un lieu saisi si la FFF n'en donne pas). */
export function incomingToRow(inc: IncomingMatch, syncedAt: string) {
  return {
    team_id: inc.team_id as number,
    opponent: inc.opponent,
    ...(inc.opponent_logo ? { opponent_logo: inc.opponent_logo } : {}),
    is_home: inc.is_home,
    kickoff_at: inc.kickoff_at,
    competition: inc.competition,
    status: inc.status,
    score_for: inc.score_for,
    score_against: inc.score_against,
    season: inc.season,
    fff_ma_no: inc.fff_ma_no,
    fff_synced_at: syncedAt,
    ...(inc.venue_name ? { venue_name: inc.venue_name, venue_address: inc.venue_address } : {}),
  }
}

/* ---------- Données collées à la main (si l'appel direct est refusé) ---------- */

/** Accepte un ou plusieurs tableaux JSON collés à la suite, ou le format Hydra. */
export function parsePastedJson(text: string): unknown[] {
  const trimmed = text.trim()
  if (!trimmed) return []
  const chunks = trimmed.startsWith('[') ? trimmed.split(/\]\s*\[/).map((c, i, all) => (i > 0 ? '[' : '') + c + (i < all.length - 1 ? ']' : '')) : [trimmed]
  const items: unknown[] = []
  for (const chunk of chunks) {
    const data: unknown = JSON.parse(chunk)
    if (Array.isArray(data)) items.push(...data)
    else if (data && typeof data === 'object' && Array.isArray((data as Record<string, unknown>)['hydra:member'])) {
      items.push(...((data as Record<string, unknown>)['hydra:member'] as unknown[]))
    } else items.push(data)
  }
  return items
}

export function isFffMatch(x: unknown): x is FffMatch {
  if (!x || typeof x !== 'object' || !('ma_no' in x)) return false
  const m = x as Record<string, unknown>
  return typeof m.competition === 'object' && m.competition !== null && 'home' in m && 'away' in m
}

export function isFffTeam(x: unknown): x is FffTeam {
  return !!x && typeof x === 'object' && 'category_code' in x && 'club' in x && !('ma_no' in x)
}

/* ---------- Classements ---------- */

/** Championnat d'une équipe avec sa phase et sa poule (pour l'adresse du classement). */
export function championshipOf(team: FffTeam): { cp_no: number; name: string; phase: number; poule: number } | null {
  const ch = team.engagements?.find((e) => e.competition.type === 'CH' && e.en_forf_gene !== 'O')
  if (!ch) return null
  return {
    cp_no: ch.competition.cp_no,
    name: prettifyName(ch.competition.name),
    phase: ch.phase?.number ?? 1,
    poule: ch.poule?.stage_number ?? 1,
  }
}

export interface FffStandingLine {
  rank: number
  point_count: number
  penalty_point_count?: number | null
  total_games_count: number
  won_games_count: number
  draw_games_count: number
  lost_games_count: number
  forfeits_games_count?: number | null
  goals_for_count: number
  goals_against_count: number
  cj_no?: number | null
  date?: string | null
  is_forfait?: boolean | null
  poule?: { name?: string | null } | null
  equipe: FffTeamRef
}

/** Ligne de classement telle que stockée et affichée par l'app. */
export interface StandingRow {
  rank: number
  name: string
  points: number
  played: number
  won: number
  drawn: number
  lost: number
  forfeits: number
  gf: number
  ga: number
  /** Différence de buts signée (l'API FFF la donne sans le signe). */
  diff: number
  penalty: number
  isClub: boolean
  withdrawn: boolean
}

export interface ParsedStanding {
  teamKey: string | null
  poule: string | null
  matchday: number | null
  date: string | null
  rows: StandingRow[]
}

export function isFffStandingLine(x: unknown): x is FffStandingLine {
  if (!x || typeof x !== 'object' || !('rank' in x) || !('point_count' in x)) return false
  const equipe = (x as { equipe?: { club?: unknown } | null }).equipe
  return !!equipe && typeof equipe === 'object' && !!equipe.club
}

/** Classement FFF → lignes de l'app, triées par rang ; repère la ligne du club. */
export function toStanding(lines: FffStandingLine[], clubNo: number, teamKey?: string): ParsedStanding {
  const sorted = [...lines].sort((a, b) => a.rank - b.rank)
  const ours = sorted.find((l) => l.equipe.club.cl_no === clubNo && (!teamKey || fffTeamKey(l.equipe) === teamKey))
  const first = sorted[0]
  return {
    teamKey: ours ? fffTeamKey(ours.equipe) : null,
    poule: first?.poule?.name ? prettifyName(first.poule.name) : null,
    matchday: first?.cj_no ?? null,
    date: first?.date ? first.date.slice(0, 10) : null,
    rows: sorted.map((l) => ({
      rank: l.rank,
      name: prettifyName(l.equipe.short_name),
      points: l.point_count,
      played: l.total_games_count,
      won: l.won_games_count,
      drawn: l.draw_games_count,
      lost: l.lost_games_count,
      forfeits: l.forfeits_games_count ?? 0,
      gf: l.goals_for_count,
      ga: l.goals_against_count,
      diff: l.goals_for_count - l.goals_against_count,
      penalty: l.penalty_point_count ?? 0,
      isClub: l === ours,
      withdrawn: Boolean(l.is_forfait),
    })),
  }
}

/** « 6e », « 1er » */
export function ordinal(rank: number): string {
  return rank === 1 ? '1er' : `${rank}e`
}
