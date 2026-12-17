import { birthYearOf, buildRows, cleanPhone, guessColumn, readTable } from './importMembers'
import type { Member } from './logic'

const now = new Date('2026-12-17T12:00:00Z')
const teams = [{ id: 5, name: 'U13 A' }, { id: 15, name: 'Seniors A' }]
const options = { teamId: null, kind: 'joueur' as const }

describe('lecture d’une liste', () => {
  it('reconnaît les colonnes courantes', () => {
    expect(['Nom', 'Prénom', 'Né(e) le', 'Tél. portable', 'Email', 'Lieu de naissance', 'N° licence'].map(guessColumn)).toEqual([
      'nom', 'prenom', 'naissance', 'telephone', 'email', 'ignorer', 'ignorer',
    ])
    expect(['Responsable légal 1', 'Téléphone père', 'Email mère', 'Nom, prénom', 'Équipe'].map(guessColumn)).toEqual([
      'parent1', 'parent1_tel', 'parent2_email', 'nom_prenom', 'equipe',
    ])
  })

  it('lit un collage depuis Excel', () => {
    const table = readTable('Nom\tPrénom\tNé(e) le\tTél\tÉquipe\nDUPONT-MARTIN\tJean\t14/03/2014\t612345678\tu13 a\n')!
    const [row] = buildRows(table, teams, [], options, now)
    expect(row).toMatchObject({
      name: 'Jean Dupont-Martin',
      existing: null,
      teams: [5],
      errors: [],
      data: { first_name: 'Jean', last_name: 'Dupont-Martin', birth_year: 2014, phone: '0612345678', kind: 'joueur' },
    })
  })

  it('lit une simple liste de joueurs', () => {
    const rows = buildRows(readTable('10 Jean Dupont\nMARTIN Léo')!, teams, [], { ...options, teamId: 15 }, now)
    expect(rows.map((r) => [r.data.shirt_number, r.data.first_name, r.data.last_name, r.teams])).toEqual([
      [10, 'Jean', 'Dupont', [15]],
      [undefined, 'Léo', 'Martin', [15]],
    ])
  })

  it('signale les lignes à corriger', () => {
    const table = readTable('Nom;Prénom;Naissance;Email;Équipe\n;Léo;;;\nPetit;Tom;hier;tom@;U99\nPetit;Tom;;;\n')!
    const rows = buildRows(table, teams, [], options, now)
    expect(rows[0]!.errors).toEqual(['Nom manquant'])
    expect(rows[1]!.errors).toHaveLength(3)
    expect(rows[2]!.errors).toEqual(['Déjà présent plus haut dans la liste'])
  })

  it('complète une fiche existante sans toucher à ses équipes ni à ses parents', () => {
    const known = {
      id: 'm1', firstName: 'Léo', lastName: 'Martin', birthYear: 2014, teams: [{ id: 5, name: 'U13 A' }], guardians: [{ name: 'Anne', phone: null, email: null }],
    } as Member
    const text = (year: string) => `Nom;Prénom;Naissance;Téléphone;Parent 1\nMARTIN;Leo;${year};0600000000;Paul\n`
    const [same] = buildRows(readTable(text('2014'))!, teams, [known], { ...options, teamId: 15 }, now)
    expect(same).toMatchObject({ existing: known, guardians: null, data: { phone: '0600000000' } })
    expect(same!.teams.sort()).toEqual([15, 5])
    expect(same!.data).not.toHaveProperty('last_name')
    // Homonyme né une autre année : nouvelle fiche
    expect(buildRows(readTable(text('2010'))!, teams, [known], options, now)[0]!.existing).toBeNull()
  })
})

it('retrouve l’année de naissance', () => {
  expect(birthYearOf('14/03/2014', now)).toBe(2014)
  expect(birthYearOf('2014-03-14', now)).toBe(2014)
  expect(birthYearOf('14/03/85', now)).toBe(1985)
  expect(birthYearOf('14/03/14', now)).toBe(2014)
  expect(birthYearOf('1987', now)).toBe(1987)
  expect(birthYearOf('?', now)).toBeNull()
})

it('répare les numéros abîmés par Excel', () => {
  expect(cleanPhone('612345678')).toBe('0612345678')
  expect(cleanPhone('06.12.34.56.78')).toBe('06.12.34.56.78')
  expect(cleanPhone('+32 475 12 34 56')).toBe('+32 475 12 34 56')
  expect(cleanPhone('abc')).toBeNull()
})
