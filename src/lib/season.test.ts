import { seasonFor } from './season'

describe('seasonFor', () => {
  it('donne la saison en cours en décembre', () => {
    expect(seasonFor(new Date('2026-12-08T20:00:00+01:00'))).toBe('2026-2027')
  })

  it('reste sur la saison précédente jusqu’au 30 juin', () => {
    expect(seasonFor(new Date('2027-06-30T23:59:00+02:00'))).toBe('2026-2027')
  })

  it('bascule le 1er juillet à minuit, heure de Paris', () => {
    // 30 juin 22:30 UTC = 1er juillet 00:30 à Paris
    expect(seasonFor(new Date('2027-06-30T22:30:00Z'))).toBe('2027-2028')
  })

  it('gère janvier', () => {
    expect(seasonFor(new Date('2027-01-15T12:00:00+01:00'))).toBe('2026-2027')
  })
})
