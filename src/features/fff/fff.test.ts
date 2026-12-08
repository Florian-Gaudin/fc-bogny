import {
  activeCompetitions,
  fffKickoff,
  fffMatchesUrl,
  fffTeamKey,
  fffTeamsUrl,
  incomingToRow,
  isFffMatch,
  isFffTeam,
  parseFffTime,
  parsePastedJson,
  planSync,
  prettifyName,
  suggestTeamName,
  teamCategory,
  teamFormat,
  toIncoming,
  type ExistingMatch,
  type FffMatch,
  type FffTeam,
} from './fff'

const BOGNY = 7640

/** Structure réelle d'un match renvoyé par l'API (R1, 8e journée), sans les personnes. */
const marnavalBogny: FffMatch = {
  ma_no: 55794299,
  competition: { cp_no: 449966, name: 'RÉGIONAL 1 HOMIRIS', type: 'CH' },
  poule_journee: { number: 8, name: '8' },
  home: { club: { cl_no: 1567 }, category_code: 'SEM', code: 1, short_name: 'MARNAVAL SC' },
  away: { club: { cl_no: BOGNY }, category_code: 'SEM', code: 1, short_name: 'BOGNY FC' },
  terrain: { te_no: 524480102, name: 'STADE CHARLES JACQUIN 2', address: 'AVENUE DU GENERAL GIRAUD', zip_code: '52100', city: 'ST DIZIER' },
  date: '2026-12-12T00:00:00+00:00',
  time: '17H00',
  home_score: null,
  away_score: null,
  home_is_forfeit: 'N',
  away_is_forfeit: 'N',
  seems_postponed: '',
}

const seniorsA: FffTeam = {
  club: { cl_no: BOGNY },
  category_code: 'SEM',
  code: 1,
  short_name: 'BOGNY FC',
  engagements: [
    { competition: { cp_no: 449168, name: 'COUPE DE FRANCE CRÉDIT AGRICOLE', type: 'CP' }, en_elimine: 'O' },
    { competition: { cp_no: 449966, name: 'RÉGIONAL 1 HOMIRIS', type: 'CH' }, en_elimine: 'N' },
    { competition: { cp_no: 458193, name: 'COUPE DU GRAND EST', type: 'CP' }, en_elimine: 'N' },
  ],
}

describe('adresses de l’API FFF', () => {
  it('construit les adresses équipes et matchs', () => {
    expect(fffTeamsUrl(BOGNY)).toBe('https://api-dofa.fff.fr/api/clubs/7640/equipes.json')
    expect(fffMatchesUrl(449966, '2026-11-17', '2027-02-02', 2)).toBe(
      'https://api-dofa.fff.fr/api/match_entities.json?competition.cp_no=449966&ma_dat[after]=2026-11-17&ma_dat[before]=2027-02-02&page=2',
    )
  })
})

describe('équipes FFF', () => {
  it('identifie une équipe par catégorie et numéro', () => {
    expect(fffTeamKey(seniorsA)).toBe('SEM-1')
  })

  it('propose des noms lisibles', () => {
    expect(suggestTeamName({ category_code: 'SEM', code: 1 }, 3)).toBe('Seniors A')
    expect(suggestTeamName({ category_code: 'SEM', code: 2 }, 3)).toBe('Seniors B')
    expect(suggestTeamName({ category_code: 'SEF', code: 1 }, 1)).toBe('Seniors F')
    expect(suggestTeamName({ category_code: 'U15', code: 2 }, 2)).toBe('U15 B')
    expect(suggestTeamName({ category_code: 'U19', code: 1 }, 1)).toBe('U19')
  })

  it('déduit la catégorie et le format de jeu', () => {
    expect(teamCategory('SEM')).toBe('Seniors')
    expect(teamCategory('SEF')).toBe('Seniors')
    expect(teamCategory('U15')).toBe('U15')
    expect(teamFormat('U13')).toBe('8')
    expect(teamFormat('U15')).toBe('11')
    expect(teamFormat('SEM')).toBe('11')
  })

  it('ne garde que les compétitions encore en cours', () => {
    expect(activeCompetitions([seniorsA])).toEqual([
      { cp_no: 449966, name: 'Régional 1 Homiris' },
      { cp_no: 458193, name: 'Coupe du Grand Est' },
    ])
  })
})

describe('mise en forme', () => {
  it('rend les noms en majuscules lisibles', () => {
    expect(prettifyName('MARNAVAL SC')).toBe('Marnaval SC')
    expect(prettifyName('STADE CHARLES JACQUIN 2')).toBe('Stade Charles Jacquin 2')
    expect(prettifyName('AVENUE DU GENERAL GIRAUD')).toBe('Avenue du General Giraud')
    expect(prettifyName("STADE DE L'ENNA 1")).toBe("Stade de l'Enna 1")
    expect(prettifyName('ST ETIENNE DU ROUVRAY')).toBe('St Etienne du Rouvray')
    expect(prettifyName('U15 RÉGIONAL 2')).toBe('U15 Régional 2')
    expect(prettifyName('CHARLEVILLE-MÉZIÈRES')).toBe('Charleville-Mézières')
    expect(prettifyName(null)).toBe('')
  })

  it('lit les heures de la FFF', () => {
    expect(parseFffTime('17H00')).toBe('17:00')
    expect(parseFffTime('9H30')).toBe('09:30')
    expect(parseFffTime('15h')).toBe('15:00')
    expect(parseFffTime('')).toBeNull()
    expect(parseFffTime(null)).toBeNull()
  })

  it('place le coup d’envoi à l’heure de Paris', () => {
    expect(fffKickoff(marnavalBogny)?.toISOString()).toBe('2026-12-12T16:00:00.000Z')
    expect(fffKickoff({ date: null, time: '17H00' })).toBeNull()
    expect(fffKickoff({ date: '2027-04-10T00:00:00+00:00', time: null })?.toISOString()).toBe('2027-04-10T13:00:00.000Z')
  })
})

describe('conversion d’un match', () => {
  const teams = new Map([['SEM-1', 1]])

  it('convertit un match à l’extérieur vu du club', () => {
    expect(toIncoming(marnavalBogny, BOGNY, teams)).toEqual({
      fff_ma_no: 55794299,
      fffTeamKey: 'SEM-1',
      team_id: 1,
      opponent: 'Marnaval SC',
      is_home: false,
      kickoff_at: '2026-12-12T16:00:00.000Z',
      competition: 'Régional 1 Homiris · J8',
      venue_name: 'Stade Charles Jacquin 2',
      venue_address: 'Avenue du General Giraud, 52100 St Dizier',
      status: 'prevu',
      score_for: null,
      score_against: null,
      season: '2026-2027',
    })
  })

  it('remet le score dans le sens du club', () => {
    const played = toIncoming({ ...marnavalBogny, home_score: 1, away_score: 3 }, BOGNY, teams)
    expect(played).toMatchObject({ status: 'joue', score_for: 3, score_against: 1 })
  })

  it('reconnaît un match reporté ou un forfait', () => {
    expect(toIncoming({ ...marnavalBogny, seems_postponed: 'O' }, BOGNY, teams)?.status).toBe('reporte')
    expect(toIncoming({ ...marnavalBogny, home_is_forfeit: 'O' }, BOGNY, teams)?.status).toBe('annule')
  })

  it('ignore les matchs d’autres clubs et ceux sans date', () => {
    expect(toIncoming(marnavalBogny, 9999, teams)).toBeNull()
    expect(toIncoming({ ...marnavalBogny, date: null }, BOGNY, teams)).toBeNull()
  })

  it('signale une équipe non reliée', () => {
    expect(toIncoming(marnavalBogny, BOGNY, new Map())?.team_id).toBeNull()
  })
})

describe('planSync', () => {
  const teams = new Map([['SEM-1', 1]])
  const inc = toIncoming(marnavalBogny, BOGNY, teams)!
  const existing = (over: Partial<ExistingMatch>): ExistingMatch => ({
    id: 10,
    team_id: 1,
    fff_ma_no: 55794299,
    kickoff_at: inc.kickoff_at,
    meeting_at: null,
    opponent: inc.opponent,
    is_home: false,
    competition: inc.competition,
    venue_name: inc.venue_name,
    venue_address: inc.venue_address,
    status: 'prevu',
    score_for: null,
    score_against: null,
    ...over,
  })

  it('crée un match absent', () => {
    expect(planSync([inc], []).creates).toHaveLength(1)
  })

  it('ne touche pas un match identique', () => {
    const plan = planSync([inc], [existing({})])
    expect(plan).toMatchObject({ creates: [], updates: [], unchanged: 1 })
  })

  it('met à jour l’horaire et décale le rendez-vous d’autant', () => {
    const plan = planSync([inc], [existing({ kickoff_at: '2026-12-12T14:00:00.000Z', meeting_at: '2026-12-12T12:45:00.000Z' })])
    expect(plan.updates[0]?.changes).toEqual(['horaire'])
    expect(plan.updates[0]?.meeting_at).toBe('2026-12-12T14:45:00.000Z')
  })

  it('relie un match saisi à la main le même jour pour la même équipe', () => {
    const plan = planSync([inc], [existing({ fff_ma_no: null, opponent: 'AS Exemple', kickoff_at: '2026-12-12T17:00:00.000Z' })])
    expect(plan.creates).toHaveLength(0)
    expect(plan.updates[0]).toMatchObject({ id: 10, linked: true, changes: ['horaire', 'adversaire'] })
  })

  it('met de côté les équipes non reliées', () => {
    const unmapped = toIncoming(marnavalBogny, BOGNY, new Map())!
    expect(planSync([unmapped], []).unmapped).toHaveLength(1)
  })

  it('prépare la ligne à enregistrer', () => {
    expect(incomingToRow(inc, '2026-12-08T22:00:00Z')).toMatchObject({
      team_id: 1,
      fff_ma_no: 55794299,
      fff_synced_at: '2026-12-08T22:00:00Z',
      venue_name: 'Stade Charles Jacquin 2',
    })
  })
})

describe('copier-coller', () => {
  it('lit un ou plusieurs tableaux JSON collés à la suite', () => {
    const one = JSON.stringify([marnavalBogny])
    expect(parsePastedJson(one)).toHaveLength(1)
    expect(parsePastedJson(`${one}\n${one}`)).toHaveLength(2)
    expect(parsePastedJson(JSON.stringify({ 'hydra:member': [marnavalBogny] }))).toHaveLength(1)
    expect(parsePastedJson('   ')).toEqual([])
  })

  it('distingue matchs et équipes', () => {
    expect(isFffMatch(marnavalBogny)).toBe(true)
    expect(isFffTeam(marnavalBogny)).toBe(false)
    expect(isFffTeam(seniorsA)).toBe(true)
  })

  it('signale un texte qui n’est pas du JSON', () => {
    expect(() => parsePastedJson('<html>Oops</html>')).toThrow()
  })
})
