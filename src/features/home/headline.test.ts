import { clubNickname, matchdayHeadline } from './headline'

describe('accroche de l’accueil', () => {
  const now = new Date('2026-12-09T10:00:00+01:00') // mercredi

  it('annonce le jour du match dans la semaine', () => {
    expect(matchdayHeadline(new Date('2026-12-12T17:00:00+01:00'), now, 'FC Bogny')).toBe('Jour de match samedi')
    expect(matchdayHeadline(new Date('2026-12-10T20:00:00+01:00'), now, 'FC Bogny')).toBe('Jour de match demain')
    expect(matchdayHeadline(new Date('2026-12-09T20:00:00+01:00'), now, 'FC Bogny')).toBe('Jour de match !')
  })

  it('encourage le club quand le match est loin ou inconnu', () => {
    expect(matchdayHeadline(new Date('2026-12-20T15:00:00+01:00'), now, 'FC Bogny')).toBe('Allez Bogny !')
    expect(matchdayHeadline(null, now, 'FC Bogny')).toBe('Allez Bogny !')
  })

  it('retire le sigle du nom du club', () => {
    expect(clubNickname('FC Bogny')).toBe('Bogny')
    expect(clubNickname('AS Saint-Loup')).toBe('Saint-Loup')
    expect(clubNickname('OFC')).toBe('OFC')
  })
})
