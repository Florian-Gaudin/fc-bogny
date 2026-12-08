/**
 * Import du calendrier de la saison depuis un fichier CSV (Excel, LibreOffice, Google Sheets).
 * Colonnes attendues (l'ordre et la casse des en-têtes sont libres) :
 *   equipe ; date ; coup_envoi ; adversaire ; lieu ; rendez_vous ; competition ; stade ; adresse
 */
import { parisDateTimeToDate } from '../../lib/dates'
import { seasonFor } from '../../lib/season'

export const CSV_COLUMNS = [
  'equipe',
  'date',
  'coup_envoi',
  'adversaire',
  'lieu',
  'rendez_vous',
  'competition',
  'stade',
  'adresse',
] as const

/** Marqueur d'encodage UTF-8 ajouté par Excel (et nécessaire pour qu'Excel lise les accents). */
const BOM = String.fromCharCode(0xfeff)

/** Accents détachés par normalize('NFD') (U+0300 à U+036F), pour comparer sans accents. */
const COMBINING_MARKS = new RegExp(`[${String.fromCharCode(0x300)}-${String.fromCharCode(0x36f)}]`, 'g')

const REQUIRED = ['equipe', 'date', 'coup_envoi', 'adversaire', 'lieu'] as const

export interface TeamRef {
  id: number
  name: string
}

export interface ImportedMatch {
  team_id: number
  opponent: string
  is_home: boolean
  kickoff_at: string
  meeting_at: string | null
  competition: string | null
  venue_name: string | null
  venue_address: string | null
  season: string
}

export interface ParsedRow {
  line: number
  teamName: string
  match: ImportedMatch | null
  errors: string[]
}

/** Découpe un CSV (séparateur « ; » ou « , », guillemets, BOM, retours Windows). */
export function parseCsv(text: string): string[][] {
  const clean = text.startsWith(BOM) ? text.slice(1) : text
  const firstLine = clean.split(/\r?\n/, 1)[0] ?? ''
  const delimiter = (firstLine.match(/;/g)?.length ?? 0) >= (firstLine.match(/,/g)?.length ?? 0) ? ';' : ','
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i]
    if (quoted) {
      if (c === '"' && clean[i + 1] === '"') {
        field += '"'
        i++
      } else if (c === '"') {
        quoted = false
      } else {
        field += c
      }
    } else if (c === '"') {
      quoted = true
    } else if (c === delimiter) {
      row.push(field)
      field = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && clean[i + 1] === '\n') i++
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else {
      field += c
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''))
}

/** « Coup d'envoi » → « coup_envoi », « Équipe » → « equipe » */
export function normalizeHeader(header: string): string {
  return header
    .normalize('NFD')
    .replace(COMBINING_MARKS, '')
    .toLowerCase()
    .trim()
    .replace(/['’]/g, ' ')
    .replace(/\bd\s/g, ' ') // « coup d envoi » → « coup envoi »
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
}

const HEADER_ALIASES: Record<string, (typeof CSV_COLUMNS)[number]> = {
  equipe: 'equipe',
  team: 'equipe',
  date: 'date',
  jour: 'date',
  coup_envoi: 'coup_envoi',
  heure: 'coup_envoi',
  horaire: 'coup_envoi',
  adversaire: 'adversaire',
  adverse: 'adversaire',
  lieu: 'lieu',
  domicile_exterieur: 'lieu',
  dom_ext: 'lieu',
  rendez_vous: 'rendez_vous',
  rdv: 'rendez_vous',
  competition: 'competition',
  stade: 'stade',
  adresse: 'adresse',
}

/** « 12/12/2026 », « 12/12/26 », « 2026-12-12 » → « 2026-12-12 » (ou null). */
export function parseFrenchDate(value: string): string | null {
  const v = value.trim()
  let y: number, m: number, d: number
  const fr = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/.exec(v)
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(v)
  if (fr) {
    d = Number(fr[1])
    m = Number(fr[2])
    y = Number(fr[3])
    if (y < 100) y += 2000
  } else if (iso) {
    y = Number(iso[1])
    m = Number(iso[2])
    d = Number(iso[3])
  } else {
    return null
  }
  const check = new Date(Date.UTC(y, m - 1, d))
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) return null
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

/** « 15:00 », « 15h », « 15h30 », « 15 h 30 », « 9:5 » → « 15:00 » (ou null). */
export function parseFrenchTime(value: string): string | null {
  const v = value.trim().toLowerCase().replace(/\s+/g, '')
  const match = /^(\d{1,2})(?:[:h](\d{1,2})?)?$/.exec(v)
  if (!match) return null
  const h = Number(match[1])
  const min = match[2] ? Number(match[2]) : 0
  if (h > 23 || min > 59) return null
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`
}

/** « D », « Dom », « Domicile », « E », « Ext », « Extérieur » → true / false (ou null). */
export function parseHomeAway(value: string): boolean | null {
  const v = value.normalize('NFD').replace(COMBINING_MARKS, '').trim().toLowerCase()
  if (['d', 'dom', 'domicile', 'home', 'reception'].includes(v)) return true
  if (['e', 'ext', 'exterieur', 'away', 'deplacement'].includes(v)) return false
  return null
}

function teamKey(name: string): string {
  return name.normalize('NFD').replace(COMBINING_MARKS, '').toLowerCase().replace(/\s+/g, ' ').trim()
}

export function parseMatchCsv(text: string, teams: TeamRef[]): { rows: ParsedRow[]; headerErrors: string[] } {
  const table = parseCsv(text)
  if (table.length === 0) return { rows: [], headerErrors: ['Le fichier est vide.'] }

  const header = (table[0] ?? []).map((h) => HEADER_ALIASES[normalizeHeader(h)] ?? null)
  const missing = REQUIRED.filter((col) => !header.includes(col))
  if (missing.length > 0) {
    return { rows: [], headerErrors: [`Colonnes manquantes : ${missing.join(', ')}. Utilise le modèle proposé.`] }
  }

  const teamsByKey = new Map(teams.map((t) => [teamKey(t.name), t]))

  const rows = table.slice(1).map((cells, index): ParsedRow => {
    const get = (col: (typeof CSV_COLUMNS)[number]) => {
      const i = header.indexOf(col)
      return i >= 0 ? (cells[i] ?? '').trim() : ''
    }
    const errors: string[] = []
    const teamName = get('equipe')
    const team = teamsByKey.get(teamKey(teamName))
    if (!teamName) errors.push('équipe manquante')
    else if (!team) errors.push(`équipe « ${teamName} » inconnue (crée-la d’abord dans Équipes)`)

    const date = parseFrenchDate(get('date'))
    if (!date) errors.push(`date « ${get('date')} » illisible (format attendu : 12/12/2026)`)

    const kickoff = parseFrenchTime(get('coup_envoi'))
    if (!kickoff) errors.push(`heure « ${get('coup_envoi')} » illisible (format attendu : 15:00)`)

    const opponent = get('adversaire')
    if (!opponent) errors.push('adversaire manquant')

    const isHome = parseHomeAway(get('lieu'))
    if (isHome === null) errors.push(`lieu « ${get('lieu')} » : écris Domicile ou Extérieur`)

    const meetingRaw = get('rendez_vous')
    const meeting = meetingRaw ? parseFrenchTime(meetingRaw) : null
    if (meetingRaw && !meeting) errors.push(`rendez-vous « ${meetingRaw} » illisible`)

    let match: ImportedMatch | null = null
    if (errors.length === 0 && team && date && kickoff && isHome !== null) {
      const kickoffAt = parisDateTimeToDate(date, kickoff)
      const meetingAt = meeting ? parisDateTimeToDate(date, meeting) : null
      if (meetingAt && meetingAt > kickoffAt) {
        errors.push('le rendez-vous est après le coup d’envoi')
      } else {
        match = {
          team_id: team.id,
          opponent,
          is_home: isHome,
          kickoff_at: kickoffAt.toISOString(),
          meeting_at: meetingAt?.toISOString() ?? null,
          competition: get('competition') || null,
          venue_name: get('stade') || null,
          venue_address: get('adresse') || null,
          season: seasonFor(kickoffAt),
        }
      }
    }
    return { line: index + 2, teamName, match, errors }
  })

  return { rows, headerErrors: [] }
}

/** Clé de doublon : même équipe, même coup d'envoi. */
export function matchKey(m: { team_id: number; kickoff_at: string }): string {
  return `${m.team_id}|${new Date(m.kickoff_at).toISOString()}`
}

/** Modèle à télécharger (avec BOM pour qu'Excel lise bien les accents). */
export function csvTemplate(teamNames: string[]): string {
  const [first = 'Seniors A', second = first] = teamNames
  const lines = [
    CSV_COLUMNS.join(';'),
    `${first};12/12/2026;18:00;AS Exemple;Domicile;16:45;;;`,
    `${second};19/12/2026;15:00;US Exemple;Extérieur;13:30;;Stade municipal;Rue du stade 08000 Ville`,
  ]
  return BOM + lines.join('\r\n') + '\r\n'
}
