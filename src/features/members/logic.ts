/** Effectifs : catégories, filtres et tri des fiches. Logique pure, testée. */
import { seasonFor } from '../../lib/season'
import { plainText } from '../../lib/text'

export type Kind = 'joueur' | 'educateur' | 'dirigeant' | 'benevole'
export type FieldPosition = 'gardien' | 'defenseur' | 'milieu' | 'attaquant'

export const KIND_LABELS: Record<Kind, string> = { joueur: 'Joueur', educateur: 'Éducateur', dirigeant: 'Dirigeant', benevole: 'Bénévole' }
export const POSITION_LABELS: Record<FieldPosition, string> = {
  gardien: 'Gardien',
  defenseur: 'Défenseur',
  milieu: 'Milieu',
  attaquant: 'Attaquant',
}

export interface Guardian {
  name: string
  phone: string | null
  email: string | null
}

export interface Member {
  id: string
  firstName: string
  lastName: string
  kind: Kind
  birthYear: number | null
  shirtNumber: number | null
  fieldPosition: FieldPosition | null
  phone: string | null
  email: string | null
  /** null : pas encore demandé */
  photoConsent: boolean | null
  photoConsentOn: string | null
  active: boolean
  profileId: string | null
  createdAt: string
  teams: { id: number; name: string }[]
  guardians: Guardian[]
}

export function memberName(m: Pick<Member, 'firstName' | 'lastName'>): string {
  return [m.firstName, m.lastName].filter(Boolean).join(' ')
}

/** Catégorie FFF de la saison d'après l'année de naissance : né en 2014 → U13 en 2026-2027. */
export function category(birthYear: number | null, now: Date): string | null {
  if (birthYear === null) return null
  const age = Number(seasonFor(now).slice(5)) - birthYear
  if (age < 5) return null
  return age <= 19 ? `U${age}` : 'Seniors'
}

/** Mineur à coup sûr, ou 18 ans dans l'année (on ne connaît que l'année de naissance). */
export function ageStatus(birthYear: number | null, now: Date): 'mineur' | '18-cette-annee' | 'majeur' | null {
  if (birthYear === null) return null
  const age = now.getFullYear() - birthYear
  return age < 18 ? 'mineur' : age === 18 ? '18-cette-annee' : 'majeur'
}

/* ---------- Ce qui manque sur une fiche ---------- */

export type Gap = 'contact' | 'parent' | 'photo' | 'equipe'

export const GAP_LABELS: Record<Gap, string> = {
  contact: 'Aucun téléphone',
  parent: 'Mineur sans parent',
  photo: 'Accord photo à demander',
  equipe: 'Sans équipe',
}

export function gaps(m: Member, now: Date): Gap[] {
  const list: Gap[] = []
  if (!m.phone && !m.guardians.some((g) => g.phone)) list.push('contact')
  if (ageStatus(m.birthYear, now) === 'mineur' && m.guardians.length === 0) list.push('parent')
  if (m.kind === 'joueur' && m.teams.length === 0) list.push('equipe')
  if (m.photoConsent === null) list.push('photo')
  return list
}

/* ---------- Filtres et tri ---------- */

export interface MemberFilters {
  search: string
  /** '' : toutes ; 'aucune' : sans équipe ; sinon identifiant */
  team: string
  kind: '' | Kind
  category: string
  /** '' : toutes les fiches actives ; un manque ; 'refus' ; 'sans-compte' ; 'archives' */
  state: '' | Gap | 'refus' | 'sans-compte' | 'archives'
  sort: 'nom' | 'numero' | 'categorie' | 'recent'
}

export const NO_FILTERS: MemberFilters = { search: '', team: '', kind: '', category: '', state: '', sort: 'nom' }

const byName = (a: Member, b: Member) =>
  (a.lastName || a.firstName).localeCompare(b.lastName || b.firstName, 'fr') || a.firstName.localeCompare(b.firstName, 'fr')

/** « U13 » < « U15 » < « Seniors » < inconnue */
function categoryRank(label: string | null): number {
  if (!label) return 1000
  return label.startsWith('U') ? Number(label.slice(1)) : 100
}

export function filterMembers(list: Member[], f: MemberFilters, now: Date): Member[] {
  const words = plainText(f.search).split(' ').filter(Boolean)
  const result = list.filter((m) => {
    if (f.state === 'archives' ? m.active : !m.active) return false
    if (f.team === 'aucune' ? m.teams.length > 0 : f.team && !m.teams.some((t) => String(t.id) === f.team)) return false
    if (f.kind && m.kind !== f.kind) return false
    if (f.category && category(m.birthYear, now) !== f.category) return false
    if (f.state === 'refus' && m.photoConsent !== false) return false
    if (f.state === 'sans-compte' && m.profileId) return false
    if (f.state && f.state in GAP_LABELS && !gaps(m, now).includes(f.state as Gap)) return false
    if (words.length > 0) {
      const text = plainText([memberName(m), m.email, m.phone, ...m.guardians.flatMap((g) => [g.name, g.phone, g.email])].filter(Boolean).join(' '))
      const digits = text.replace(/[^0-9]/g, '')
      if (!words.every((w) => text.includes(w) || (/^[0-9]{3,}$/.test(w) && digits.includes(w)))) return false
    }
    return true
  })
  return result.sort((a, b) => {
    if (f.sort === 'numero') return (a.shirtNumber ?? 999) - (b.shirtNumber ?? 999) || byName(a, b)
    if (f.sort === 'categorie') return categoryRank(category(a.birthYear, now)) - categoryRank(category(b.birthYear, now)) || byName(a, b)
    if (f.sort === 'recent') return b.createdAt.localeCompare(a.createdAt) || byName(a, b)
    return byName(a, b)
  })
}

/** Catégories présentes dans la liste, de la plus jeune à la plus âgée. */
export function categoriesOf(list: Member[], now: Date): string[] {
  const set = new Set(list.map((m) => category(m.birthYear, now)).filter((c): c is string => c !== null))
  return [...set].sort((a, b) => categoryRank(a) - categoryRank(b))
}

/* ---------- Contacts ---------- */

/** « 06 12 34 56 78 » → « +33612345678 » ; un numéro déjà international est gardé. */
export function internationalPhone(phone: string): string {
  const digits = phone.replace(/[^0-9+]/g, '')
  if (digits.startsWith('+')) return digits
  if (digits.startsWith('00')) return `+${digits.slice(2)}`
  return digits.startsWith('0') ? `+33${digits.slice(1)}` : `+${digits}`
}

/** Adresses e-mail à contacter : celle du membre majeur, celles des parents pour un mineur. */
export function contactEmails(list: Member[], now: Date): string[] {
  const emails = list.flatMap((m) => {
    const parents = m.guardians.map((g) => g.email)
    const own = ageStatus(m.birthYear, now) === 'mineur' && parents.some(Boolean) ? [] : [m.email]
    return [...own, ...(ageStatus(m.birthYear, now) === 'majeur' ? [] : parents)]
  })
  return [...new Set(emails.filter((e): e is string => Boolean(e)))]
}

export function memberRows(list: Member[], now: Date): (string | number)[][] {
  const consent = (m: Member) => (m.photoConsent === null ? 'à demander' : m.photoConsent ? 'oui' : 'non')
  return [
    ['Nom', 'Prénom', 'Type', 'Équipes', 'Catégorie', 'Année de naissance', 'Numéro', 'Poste', 'Téléphone', 'E-mail', 'Parent 1', 'Téléphone parent 1', 'E-mail parent 1', 'Parent 2', 'Téléphone parent 2', 'E-mail parent 2', 'Accord photo'],
    ...list.map((m) => [
      m.lastName,
      m.firstName,
      KIND_LABELS[m.kind],
      m.teams.map((t) => t.name).join(', '),
      category(m.birthYear, now) ?? '',
      m.birthYear ?? '',
      m.shirtNumber ?? '',
      m.fieldPosition ? POSITION_LABELS[m.fieldPosition] : '',
      m.phone ?? '',
      m.email ?? '',
      m.guardians[0]?.name ?? '',
      m.guardians[0]?.phone ?? '',
      m.guardians[0]?.email ?? '',
      m.guardians[1]?.name ?? '',
      m.guardians[1]?.phone ?? '',
      m.guardians[1]?.email ?? '',
      consent(m),
    ]),
  ]
}

/** « Léo Martin » → prénom et nom ; un seul mot : c'est le nom. */
export function splitName(name: string): { first: string; last: string } {
  const words = name.trim().split(/\s+/)
  return words.length < 2 ? { first: '', last: words[0] ?? '' } : { first: words[0]!, last: words.slice(1).join(' ') }
}
