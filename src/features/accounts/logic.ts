/** Comptes de l'app : filtres, tri, rapprochement avec les fiches. Logique pure, testée. */
import { seasonFor } from '../../lib/season'
import { plainText } from '../../lib/text'
import { ROLES, ROLE_LABELS, displayName, type AppRole } from '../auth/roles'
import type { Member } from '../members/logic'

export interface Account {
  id: string
  email: string
  first_name: string | null
  last_name: string | null
  role: AppRole
  created_at: string
  last_sign_in_at: string | null
  disabled_at: string | null
  member_number: number | null
  valid_season: string | null
  member_id: string | null
  buvette_access: boolean
}

export interface AccountFilters {
  search: string
  role: '' | AppRole
  card: '' | 'valide' | 'a-valider'
  state: '' | 'actifs' | 'suspendus' | 'jamais' | 'inactifs'
  access: '' | 'buvette' | 'avec-fiche' | 'sans-fiche'
  sort: 'nom' | 'recent' | 'connexion' | 'role'
}

export const NO_FILTERS: AccountFilters = { search: '', role: '', card: '', state: '', access: '', sort: 'nom' }

const INACTIVE_MS = 90 * 86_400_000

export const isCardValid = (a: Account, now: Date) => a.valid_season === seasonFor(now)

/** La caisse est ouverte aux dirigeants et aux bénévoles autorisés. */
export const canUseBuvette = (a: Account) => a.buvette_access || a.role === 'dirigeant' || a.role === 'president'

function sortName(a: Account): string {
  return [a.last_name, a.first_name].filter(Boolean).join(' ') || a.email
}

export function filterAccounts(list: Account[], f: AccountFilters, now: Date): Account[] {
  const words = plainText(f.search).split(' ').filter(Boolean)
  const since = now.getTime() - INACTIVE_MS
  return list
    .filter((a) => {
      if (f.role && a.role !== f.role) return false
      if (f.card && (f.card === 'valide') !== isCardValid(a, now)) return false
      if (f.state === 'actifs' && a.disabled_at) return false
      if (f.state === 'suspendus' && !a.disabled_at) return false
      if (f.state === 'jamais' && a.last_sign_in_at) return false
      if (f.state === 'inactifs' && (!a.last_sign_in_at || Date.parse(a.last_sign_in_at) > since)) return false
      if (f.access === 'buvette' && !canUseBuvette(a)) return false
      if (f.access === 'avec-fiche' && !a.member_id) return false
      if (f.access === 'sans-fiche' && a.member_id) return false
      const text = plainText(`${displayName(a)} ${a.email}`)
      return words.every((w) => text.includes(w))
    })
    .sort((a, b) => {
      const byName = sortName(a).localeCompare(sortName(b), 'fr')
      if (f.sort === 'recent') return b.created_at.localeCompare(a.created_at) || byName
      if (f.sort === 'connexion') return (b.last_sign_in_at ?? '').localeCompare(a.last_sign_in_at ?? '') || byName
      if (f.sort === 'role') return ROLES.indexOf(b.role) - ROLES.indexOf(a.role) || byName
      return byName
    })
}

/** Actions possibles sur un compte (même règle qu'en base) : jamais le sien ; un dirigeant n'agit ni sur un dirigeant ni sur le président. */
export function canAdminAccount(actor: { id: string; role: AppRole | null }, target: Account): boolean {
  if (actor.id === target.id) return false
  if (actor.role === 'president') return true
  return actor.role === 'dirigeant' && target.role !== 'dirigeant' && target.role !== 'president'
}

const nameKey = (first: string | null, last: string | null) =>
  plainText(`${first ?? ''} ${last ?? ''}`).split(' ').filter(Boolean).sort().join(' ')

/** Fiche sans compte qui correspond sûrement : même e-mail, sinon même nom (s'il n'y a pas d'homonyme). */
export function suggestMember(account: Account, members: Member[]): Member | null {
  const free = members.filter((m) => !m.profileId && m.active)
  const byEmail = free.filter((m) => m.email && m.email.toLowerCase() === account.email.toLowerCase())
  if (byEmail.length === 1) return byEmail[0]!
  const key = nameKey(account.first_name, account.last_name)
  const byName = key ? free.filter((m) => nameKey(m.firstName, m.lastName) === key) : []
  return byName.length === 1 ? byName[0]! : null
}

export function accountRows(list: Account[], now: Date): (string | number)[][] {
  return [
    ['Nom', 'Prénom', 'E-mail', 'Rôle', 'Carte n°', 'Carte valide', 'Buvette', 'Fiche reliée', 'Compte créé le', 'Dernière connexion', 'Suspendu'],
    ...list.map((a) => [
      a.last_name ?? '',
      a.first_name ?? '',
      a.email,
      ROLE_LABELS[a.role],
      a.member_number ?? '',
      isCardValid(a, now) ? 'oui' : 'non',
      canUseBuvette(a) ? 'oui' : 'non',
      a.member_id ? 'oui' : 'non',
      a.created_at.slice(0, 10),
      a.last_sign_in_at?.slice(0, 10) ?? 'jamais',
      a.disabled_at ? 'oui' : 'non',
    ]),
  ]
}
