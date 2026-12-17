import { NO_FILTERS, ageStatus, category, contactEmails, filterMembers, gaps, internationalPhone, splitName, type Member } from './logic'

const now = new Date('2026-12-17T12:00:00Z')
const member = (over: Partial<Member>): Member => ({
  id: 'x',
  firstName: 'Léo',
  lastName: 'Martin',
  kind: 'joueur',
  birthYear: null,
  shirtNumber: null,
  fieldPosition: null,
  phone: null,
  email: null,
  photoConsent: null,
  photoConsentOn: null,
  active: true,
  profileId: null,
  createdAt: '2026-12-01',
  teams: [],
  guardians: [],
  ...over,
})

describe('catégories', () => {
  it('suit la saison, pas l’année civile', () => {
    expect(category(2014, now)).toBe('U13')
    expect(category(2014, new Date('2027-07-02T12:00:00Z'))).toBe('U14')
    expect(category(2008, now)).toBe('U19')
    expect(category(1990, now)).toBe('Seniors')
    expect(category(null, now)).toBeNull()
  })

  it('distingue les mineurs', () => {
    expect(ageStatus(2014, now)).toBe('mineur')
    expect(ageStatus(2008, now)).toBe('18-cette-annee')
    expect(ageStatus(1990, now)).toBe('majeur')
  })
})

describe('filtres des fiches', () => {
  const u13 = { id: 5, name: 'U13 A' }
  const list = [
    member({ id: 'a', lastName: 'Zidane', birthYear: 1990, shirtNumber: 10, phone: '06 11 22 33 44', photoConsent: true, profileId: 'p' }),
    member({ id: 'b', lastName: 'Élan', birthYear: 2014, teams: [u13], guardians: [{ name: 'Anne Élan', phone: '0655443322', email: 'anne@exemple.fr' }] }),
    member({ id: 'c', lastName: 'Bernard', kind: 'educateur', photoConsent: false, shirtNumber: 1 }),
    member({ id: 'd', lastName: 'Ancien', active: false }),
  ]
  const ids = (f: Partial<typeof NO_FILTERS>) => filterMembers(list, { ...NO_FILTERS, ...f }, now).map((m) => m.id)

  it('trie par nom sans tenir compte des accents, sans les archives', () => {
    expect(ids({})).toEqual(['c', 'b', 'a'])
    expect(ids({ state: 'archives' })).toEqual(['d'])
    expect(ids({ sort: 'numero' })).toEqual(['c', 'a', 'b'])
    expect(ids({ sort: 'categorie' })).toEqual(['b', 'a', 'c'])
  })

  it('cherche par nom, parent ou téléphone', () => {
    expect(ids({ search: 'elan leo' })).toEqual(['b'])
    expect(ids({ search: 'anne' })).toEqual(['b'])
    expect(ids({ search: '112233' })).toEqual(['a'])
  })

  it('combine équipe, type, catégorie et état', () => {
    expect(ids({ team: '5' })).toEqual(['b'])
    expect(ids({ team: 'aucune' })).toEqual(['c', 'a'])
    expect(ids({ kind: 'educateur' })).toEqual(['c'])
    expect(ids({ category: 'U13' })).toEqual(['b'])
    expect(ids({ state: 'refus' })).toEqual(['c'])
    expect(ids({ state: 'sans-compte' })).toEqual(['c', 'b'])
    expect(ids({ state: 'photo' })).toEqual(['b'])
  })

  it('signale ce qui manque', () => {
    expect(gaps(list[1]!, now)).toEqual(['photo'])
    expect(gaps(member({ birthYear: 2015 }), now)).toEqual(['contact', 'parent', 'equipe', 'photo'])
  })

  it('écrit aux parents des mineurs, pas aux enfants', () => {
    const child = member({ birthYear: 2014, email: 'enfant@exemple.fr', guardians: [{ name: 'A', phone: null, email: 'parent@exemple.fr' }] })
    const adult = member({ birthYear: 1990, email: 'adulte@exemple.fr' })
    expect(contactEmails([child, adult, adult], now)).toEqual(['parent@exemple.fr', 'adulte@exemple.fr'])
  })
})

it('met les numéros au format international', () => {
  expect(internationalPhone('06 12 34 56 78')).toBe('+33612345678')
  expect(internationalPhone('+32 475 12 34 56')).toBe('+32475123456')
  expect(internationalPhone('0032475123456')).toBe('+32475123456')
})

it('sépare prénom et nom', () => {
  expect(splitName('Jean De La Tour')).toEqual({ first: 'Jean', last: 'De La Tour' })
  expect(splitName('Dupont')).toEqual({ first: '', last: 'Dupont' })
})
