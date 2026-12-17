import type { Member } from '../members/logic'
import { NO_FILTERS, canAdminAccount, filterAccounts, suggestMember, type Account } from './logic'

const now = new Date('2026-12-17T12:00:00Z')
const account = (over: Partial<Account>): Account => ({
  id: 'x',
  email: 'x@exemple.fr',
  first_name: null,
  last_name: null,
  role: 'supporter',
  created_at: '2026-12-01T00:00:00Z',
  last_sign_in_at: '2026-12-10T00:00:00Z',
  disabled_at: null,
  member_number: 3,
  valid_season: null,
  member_id: null,
  buvette_access: false,
  ...over,
})

describe('filtres des comptes', () => {
  const list = [
    account({ id: 'a', first_name: 'Zoé', last_name: 'Arnaud', role: 'joueur', valid_season: '2026-2027', member_id: 'm' }),
    account({ id: 'b', first_name: 'Paul', last_name: 'Émond', role: 'president', last_sign_in_at: '2026-12-16T00:00:00Z' }),
    account({ id: 'c', email: 'benevole@exemple.fr', buvette_access: true, last_sign_in_at: null, created_at: '2026-12-15T00:00:00Z' }),
    account({ id: 'd', first_name: 'Max', last_name: 'Zeller', disabled_at: '2026-12-02', valid_season: '2025-2026', last_sign_in_at: '2026-07-01T00:00:00Z' }),
  ]
  const ids = (f: Partial<typeof NO_FILTERS>) => filterAccounts(list, { ...NO_FILTERS, ...f }, now).map((a) => a.id)

  it('trie par nom, connexion, ancienneté ou rôle', () => {
    expect(ids({})).toEqual(['a', 'c', 'b', 'd'])
    expect(ids({ sort: 'connexion' })).toEqual(['b', 'a', 'd', 'c'])
    expect(ids({ sort: 'recent' })[0]).toBe('c')
    expect(ids({ sort: 'role' }).slice(0, 2)).toEqual(['b', 'a'])
  })

  it('filtre par rôle, carte, état et accès', () => {
    expect(ids({ role: 'joueur' })).toEqual(['a'])
    expect(ids({ card: 'valide' })).toEqual(['a'])
    expect(ids({ card: 'a-valider' })).toEqual(['c', 'b', 'd'])
    expect(ids({ state: 'suspendus' })).toEqual(['d'])
    expect(ids({ state: 'jamais' })).toEqual(['c'])
    expect(ids({ state: 'inactifs' })).toEqual(['d'])
    expect(ids({ access: 'buvette' })).toEqual(['c', 'b'])
    expect(ids({ access: 'avec-fiche' })).toEqual(['a'])
    expect(ids({ search: 'emond paul' })).toEqual(['b'])
    expect(ids({ search: 'benevole@' })).toEqual(['c'])
  })
})

it('limite les actions comme la base', () => {
  const dirigeant = { id: 'd', role: 'dirigeant' as const }
  expect(canAdminAccount(dirigeant, account({ role: 'coach' }))).toBe(true)
  expect(canAdminAccount(dirigeant, account({ role: 'dirigeant' }))).toBe(false)
  expect(canAdminAccount({ id: 'x', role: 'president' }, account({ id: 'x' }))).toBe(false)
  expect(canAdminAccount({ id: 'p', role: 'president' }, account({ role: 'president' }))).toBe(true)
})

it('propose la fiche qui correspond au compte', () => {
  const m = (over: Partial<Member>) => ({ id: 'm', firstName: 'Léo', lastName: 'Martin', email: null, profileId: null, active: true, ...over }) as Member
  const leo = account({ first_name: 'leo', last_name: 'MARTIN', email: 'leo@exemple.fr' })
  expect(suggestMember(leo, [m({ id: '1' }), m({ id: '2', lastName: 'Autre' })])?.id).toBe('1')
  // Homonymes : on ne devine pas, sauf si l'e-mail tranche
  expect(suggestMember(leo, [m({ id: '1' }), m({ id: '2' })])).toBeNull()
  expect(suggestMember(leo, [m({ id: '1' }), m({ id: '2', email: 'leo@exemple.fr' })])?.id).toBe('2')
  expect(suggestMember(leo, [m({ id: '1', profileId: 'p' })])).toBeNull()
})
