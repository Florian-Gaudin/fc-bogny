/**
 * Import d'une liste de membres : fichier CSV, ou lignes copiées depuis Excel (Footclubs ou autre).
 * Les colonnes sont reconnues d'après leur titre, et peuvent être corrigées à la main.
 */
import { normalizeHeader, parseCsv } from '../matches/csvImport'
import { parsePlayerLines } from '../tactics/logic'
import { plainText } from '../../lib/text'
import { memberName, splitName, type Guardian, type Kind, type Member } from './logic'

export type Column =
  | 'ignorer'
  | 'nom'
  | 'prenom'
  | 'nom_prenom'
  | 'naissance'
  | 'numero'
  | 'telephone'
  | 'email'
  | 'equipe'
  | 'parent1'
  | 'parent1_tel'
  | 'parent1_email'
  | 'parent2'
  | 'parent2_tel'
  | 'parent2_email'

export const COLUMN_LABELS: Record<Column, string> = {
  ignorer: 'Ne pas importer',
  nom: 'Nom',
  prenom: 'Prénom',
  nom_prenom: 'Nom et prénom',
  naissance: 'Naissance (date ou année)',
  numero: 'Numéro de maillot',
  telephone: 'Téléphone',
  email: 'E-mail',
  equipe: 'Équipe',
  parent1: 'Parent 1 : nom',
  parent1_tel: 'Parent 1 : téléphone',
  parent1_email: 'Parent 1 : e-mail',
  parent2: 'Parent 2 : nom',
  parent2_tel: 'Parent 2 : téléphone',
  parent2_email: 'Parent 2 : e-mail',
}

/** Découpe un texte collé depuis un tableur (tabulations) ou un CSV. */
export function parseTable(text: string): string[][] {
  if (!text.includes('\t')) return parseCsv(text)
  return text
    .split(/\r?\n/)
    .map((line) => line.split('\t').map((c) => c.trim().replace(/^"(.*)"$/, '$1')))
    .filter((r) => r.some((c) => c !== ''))
}

export function guessColumn(header: string): Column {
  const h = normalizeHeader(header)
  const parent = /parent|pere|mere|tuteur|responsable|representant|legal/.test(h)
  const second = /2|mere|second/.test(h)
  const phone = /tel|portable|mobile|gsm/.test(h)
  const mail = /mail|courriel/.test(h)
  if (parent) {
    if (phone) return second ? 'parent2_tel' : 'parent1_tel'
    if (mail) return second ? 'parent2_email' : 'parent1_email'
    return /prenom/.test(h) && !/nom_|_nom/.test(h.replace('prenom', '')) ? 'ignorer' : second ? 'parent2' : 'parent1'
  }
  if (mail) return 'email'
  if (phone) return 'telephone'
  if (/naissance|^ne_|^nee_|^ne$|^nee$/.test(h) && !/lieu|ville|pays|dep/.test(h)) return 'naissance'
  if (/equipe/.test(h)) return 'equipe'
  if (/maillot|^numero$|^n$|^no$/.test(h)) return 'numero'
  if (/nom_(et_)?prenom|prenom_(et_)?nom|nom_complet|^joueur$|^licencie$/.test(h)) return 'nom_prenom'
  if (/^prenom/.test(h)) return 'prenom'
  if (/^nom/.test(h)) return 'nom'
  return 'ignorer'
}

export interface Table {
  headers: string[]
  columns: Column[]
  rows: string[][]
}

/** Tableau avec titres reconnus, ou simple liste (« 10 Dupont » par ligne). Null si vide. */
export function readTable(text: string): Table | null {
  const all = parseTable(text)
  const first = all[0]
  if (!first) return null
  const columns = first.map(guessColumn)
  if (columns.includes('nom') || columns.includes('nom_prenom')) {
    // Deux colonnes du même type : seule la première compte
    return { headers: first, columns: columns.map((c, i) => (columns.indexOf(c) === i ? c : 'ignorer')), rows: all.slice(1) }
  }
  if (first.length === 1) {
    return {
      headers: ['Numéro', 'Joueur'],
      columns: ['numero', 'nom_prenom'],
      rows: parsePlayerLines(text).map((p) => [p.number === null ? '' : String(p.number), p.name]),
    }
  }
  return { headers: first.map((_, i) => `Colonne ${i + 1}`), columns: first.map(() => 'ignorer'), rows: all }
}

/* ---------- Lignes prêtes à enregistrer ---------- */

export interface ImportRow {
  line: number
  name: string
  /** Fiche existante complétée, ou nouvelle fiche (null). */
  existing: Member | null
  data: Record<string, string | number | null>
  teams: number[]
  guardians: Guardian[] | null
  errors: string[]
}

export interface ImportOptions {
  /** Équipe donnée à tous (en plus de celle de la colonne « Équipe »). */
  teamId: number | null
  kind: Kind
}

const properCase = (s: string) =>
  s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (_, sep: string, c: string) => sep + c.toUpperCase()) : s

/** Année d'une date « 14/03/2014 », « 2014-03-14 », « 14/03/14 » ou d'une année seule. */
export function birthYearOf(text: string, now: Date): number | null {
  const full = /(?:^|[^0-9])((?:19|20)[0-9]{2})(?:[^0-9]|$)/.exec(text)
  if (full) return Number(full[1])
  const short = /^[0-9]{1,2}[/.-][0-9]{1,2}[/.-]([0-9]{2})$/.exec(text.trim())
  if (!short) return null
  const yy = Number(short[1])
  return yy > now.getFullYear() % 100 ? 1900 + yy : 2000 + yy
}

/** Excel retire souvent le 0 du début : « 612345678 » → « 0612345678 ». */
export function cleanPhone(text: string): string | null {
  const t = text.trim().replace(/[^0-9+ .()/-]/g, '')
  const digits = t.replace(/[^0-9]/g, '')
  if (digits.length < 6) return null
  return /^[1-9][0-9]{8}$/.test(digits) && !t.startsWith('+') ? `0${digits}` : t.slice(0, 24)
}

const cleanEmail = (text: string) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim()) ? text.trim().toLowerCase() : null)

const nameKey = (first: string, last: string) => plainText(`${first} ${last}`).split(' ').filter(Boolean).sort().join(' ')

export function buildRows(table: Table, teams: { id: number; name: string }[], existing: Member[], options: ImportOptions, now: Date): ImportRow[] {
  const byName = new Map<string, Member[]>()
  for (const m of existing) {
    const key = nameKey(m.firstName, m.lastName)
    byName.set(key, [...(byName.get(key) ?? []), m])
  }
  const seen = new Set<string>()

  return table.rows.map((cells, i) => {
    const get = (column: Column) => {
      const at = table.columns.indexOf(column)
      return at < 0 ? '' : (cells[at] ?? '').trim()
    }
    const errors: string[] = []
    let last = properCase(get('nom'))
    let first = properCase(get('prenom'))
    const both = get('nom_prenom')
    if (!last && both) {
      // « DUPONT Jean » : le nom est en majuscules ; sinon « Jean Dupont »
      const words = both.split(/\s+/)
      const upper = words.filter((w) => w.length > 1 && w === w.toUpperCase() && /\p{L}/u.test(w))
      if (upper.length > 0 && upper.length < words.length) {
        last = properCase(upper.join(' '))
        first = words.filter((w) => !upper.includes(w)).join(' ')
      } else {
        const split = splitName(properCase(both))
        last = split.last
        first = split.first
      }
    }
    if (!last) errors.push('Nom manquant')
    last = last.slice(0, 60)
    first = first.slice(0, 60)

    const data: ImportRow['data'] = {}
    const birth = get('naissance')
    if (birth) {
      const year = birthYearOf(birth, now)
      if (year === null || year < 1920 || year > now.getFullYear()) errors.push(`Naissance illisible : « ${birth} »`)
      else data.birth_year = year
    }
    const number = get('numero')
    if (number) {
      if (/^[0-9]{1,2}$/.test(number)) data.shirt_number = Number(number)
      else errors.push(`Numéro illisible : « ${number} »`)
    }
    const phone = get('telephone')
    if (phone) {
      const clean = cleanPhone(phone)
      if (clean) data.phone = clean
      else errors.push(`Téléphone illisible : « ${phone} »`)
    }
    const email = get('email')
    if (email) {
      const clean = cleanEmail(email)
      if (clean) data.email = clean
      else errors.push(`E-mail illisible : « ${email} »`)
    }

    const teamIds = new Set<number>(options.teamId === null ? [] : [options.teamId])
    const teamName = get('equipe')
    if (teamName) {
      const team = teams.find((t) => plainText(t.name) === plainText(teamName))
      if (team) teamIds.add(team.id)
      else errors.push(`Équipe inconnue : « ${teamName} »`)
    }

    const guardians = (['parent1', 'parent2'] as const)
      .map((p) => ({ name: properCase(get(p)), phone: cleanPhone(get(`${p}_tel`)), email: cleanEmail(get(`${p}_email`)) }))
      .filter((g) => g.name || g.phone || g.email)
      .map((g) => ({ ...g, name: (g.name || 'Parent').slice(0, 80) }))

    // Même nom : on complète la fiche, sauf si les années de naissance se contredisent
    const key = nameKey(first, last)
    const match = (byName.get(key) ?? []).find((m) => m.birthYear === null || data.birth_year === undefined || m.birthYear === data.birth_year) ?? null
    const identity = `${key}|${data.birth_year ?? ''}`
    if (last && seen.has(identity)) errors.push('Déjà présent plus haut dans la liste')
    seen.add(identity)

    if (match) match.teams.forEach((t) => teamIds.add(t.id))
    else {
      data.first_name = first
      data.last_name = last
      data.kind = options.kind
    }
    return {
      line: i + 1,
      name: match ? memberName(match) : memberName({ firstName: first, lastName: last }) || '(sans nom)',
      existing: match,
      data,
      teams: [...teamIds],
      // On ne remplace pas des parents déjà saisis
      guardians: guardians.length > 0 && (!match || match.guardians.length === 0) ? guardians : null,
      errors,
    }
  })
}
