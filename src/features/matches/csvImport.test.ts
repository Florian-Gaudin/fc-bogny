import {
  csvTemplate,
  matchKey,
  normalizeHeader,
  parseCsv,
  parseFrenchDate,
  parseFrenchTime,
  parseHomeAway,
  parseMatchCsv,
} from './csvImport'

const teams = [
  { id: 1, name: 'Seniors A' },
  { id: 2, name: 'U15' },
]

describe('lecture CSV', () => {
  it('détecte le point-virgule (Excel français) et gère BOM, guillemets et retours Windows', () => {
    const rows = parseCsv(String.fromCharCode(0xfeff) + 'a;b;c\r\n1;"deux; et ""trois""";4\r\n\r\n')
    expect(rows).toEqual([
      ['a', 'b', 'c'],
      ['1', 'deux; et "trois"', '4'],
    ])
  })

  it('accepte aussi la virgule', () => {
    expect(parseCsv('a,b\n1,2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ])
  })

  it('normalise les en-têtes', () => {
    expect(normalizeHeader('Équipe')).toBe('equipe')
    expect(normalizeHeader('Coup d’envoi')).toBe('coup_envoi')
    expect(normalizeHeader('Rendez-vous')).toBe('rendez_vous')
    expect(normalizeHeader(' Domicile / Extérieur ')).toBe('domicile_exterieur')
  })
})

describe('valeurs en français', () => {
  it('lit les dates', () => {
    expect(parseFrenchDate('12/12/2026')).toBe('2026-12-12')
    expect(parseFrenchDate('5/1/27')).toBe('2027-01-05')
    expect(parseFrenchDate('2027-01-16')).toBe('2027-01-16')
    expect(parseFrenchDate('31/02/2027')).toBeNull()
    expect(parseFrenchDate('samedi')).toBeNull()
  })

  it('lit les heures', () => {
    expect(parseFrenchTime('15:00')).toBe('15:00')
    expect(parseFrenchTime('15h')).toBe('15:00')
    expect(parseFrenchTime('15h30')).toBe('15:30')
    expect(parseFrenchTime('15 h 30')).toBe('15:30')
    expect(parseFrenchTime('9:5')).toBe('09:05')
    expect(parseFrenchTime('25:00')).toBeNull()
  })

  it('lit domicile / extérieur', () => {
    expect(parseHomeAway('Domicile')).toBe(true)
    expect(parseHomeAway('D')).toBe(true)
    expect(parseHomeAway('Extérieur')).toBe(false)
    expect(parseHomeAway('ext')).toBe(false)
    expect(parseHomeAway('?')).toBeNull()
  })
})

describe('parseMatchCsv', () => {
  const header = 'Équipe;Date;Coup d’envoi;Adversaire;Lieu;Rendez-vous;Compétition;Stade;Adresse'

  it('transforme les lignes valides en matchs (heure de Paris → UTC)', () => {
    const { rows, headerErrors } = parseMatchCsv(
      `${header}\nseniors a;12/12/2026;18h;AS Exemple;D;16h45;;;\nU15;16/01/2027;14:30;US Démo;Extérieur;;Coupe;Stade municipal;08000 Ville`,
      teams,
    )
    expect(headerErrors).toEqual([])
    expect(rows).toHaveLength(2)
    expect(rows[0]?.errors).toEqual([])
    expect(rows[0]?.match).toEqual({
      team_id: 1,
      opponent: 'AS Exemple',
      is_home: true,
      kickoff_at: '2026-12-12T17:00:00.000Z',
      meeting_at: '2026-12-12T15:45:00.000Z',
      competition: null,
      venue_name: null,
      venue_address: null,
      season: '2026-2027',
    })
    expect(rows[1]?.match).toMatchObject({ team_id: 2, is_home: false, competition: 'Coupe', venue_name: 'Stade municipal' })
  })

  it('explique chaque erreur avec le numéro de ligne', () => {
    const { rows } = parseMatchCsv(`${header}\nVétérans;31/02/2027;midi;;Ailleurs;20:00;;;`, teams)
    expect(rows[0]?.line).toBe(2)
    expect(rows[0]?.match).toBeNull()
    expect(rows[0]?.errors).toEqual([
      'équipe « Vétérans » inconnue (crée-la d’abord dans Équipes)',
      'date « 31/02/2027 » illisible (format attendu : 12/12/2026)',
      'heure « midi » illisible (format attendu : 15:00)',
      'adversaire manquant',
      'lieu « Ailleurs » : écris Domicile ou Extérieur',
    ])
  })

  it('refuse un rendez-vous après le coup d’envoi', () => {
    const { rows } = parseMatchCsv(`${header}\nU15;12/12/2026;14:00;X;D;15:00;;;`, teams)
    expect(rows[0]?.errors).toEqual(['le rendez-vous est après le coup d’envoi'])
  })

  it('signale les colonnes obligatoires manquantes', () => {
    const { headerErrors } = parseMatchCsv('equipe;date\nU15;12/12/2026', teams)
    expect(headerErrors[0]).toMatch(/Colonnes manquantes : coup_envoi, adversaire, lieu/)
  })

  it('relit son propre modèle sans erreur', () => {
    const { rows, headerErrors } = parseMatchCsv(csvTemplate(['Seniors A', 'U15']), teams)
    expect(headerErrors).toEqual([])
    expect(rows.every((r) => r.errors.length === 0)).toBe(true)
  })

  it('identifie les doublons par équipe et coup d’envoi', () => {
    expect(matchKey({ team_id: 1, kickoff_at: '2026-12-12T17:00:00Z' })).toBe(
      matchKey({ team_id: 1, kickoff_at: '2026-12-12T17:00:00.000Z' }),
    )
  })
})
