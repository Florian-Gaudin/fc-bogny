import { sampleMatch } from '../../test/fixtures'
import { matchSides, matchTitle, matchToCalendarEvent } from './format'

describe('format des matchs', () => {
  it('place l’équipe qui reçoit en premier', () => {
    expect(matchSides(sampleMatch, 'FC Bogny')).toEqual(['FC Bogny', 'US Revin'])
    expect(matchSides({ ...sampleMatch, is_home: false }, 'FC Bogny')).toEqual(['US Revin', 'FC Bogny'])
  })

  it('compose le titre avec l’équipe du club', () => {
    expect(matchTitle(sampleMatch, 'FC Bogny')).toBe('FC Bogny – US Revin (Seniors A)')
    expect(matchTitle({ ...sampleMatch, team: null }, 'FC Bogny')).toBe('FC Bogny – US Revin')
  })

  it('crée l’événement d’agenda (2 h, heures de Paris dans la description)', () => {
    const e = matchToCalendarEvent(sampleMatch, 'FC Bogny', 'https://example.org/')
    expect(e.uid).toBe('match-12@fc-bogny')
    expect(e.start.toISOString()).toBe('2026-12-12T14:00:00.000Z')
    expect(e.end.toISOString()).toBe('2026-12-12T16:00:00.000Z')
    expect(e.location).toBe('Stade Pierre Malicet, 08120 Bogny-sur-Meuse')
    expect(e.description).toBe('R1 Grand-Est\nRendez-vous : 13 h 45\nCoup d’envoi : 15 h 00')
  })
})

describe('issue d’un match', () => {
  it('donne V, N ou D du point de vue du club', async () => {
    const { matchOutcome } = await import('./api')
    expect(matchOutcome({ score_for: 3, score_against: 1 })).toBe('V')
    expect(matchOutcome({ score_for: 1, score_against: 1 })).toBe('N')
    expect(matchOutcome({ score_for: 0, score_against: 2 })).toBe('D')
    expect(matchOutcome({ score_for: null, score_against: null })).toBeNull()
  })
})
