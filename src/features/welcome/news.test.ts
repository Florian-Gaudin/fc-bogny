import type { MatchWithTeam } from '../matches/api'
import type { TeamStanding } from '../standings/api'
import { welcomeNews } from './news'

const match = (over: Partial<MatchWithTeam>, team = 'Seniors A') =>
  ({ id: 1, status: 'joue', kickoff_at: '2026-12-12T16:00:00Z', is_home: true, opponent: 'X', score_for: 1, score_against: 3, team: { id: 1, name: team }, ...over }) as MatchWithTeam

const now = new Date('2026-12-20T12:00:00Z')

describe('nouvelles du message de bienvenue', () => {
  it('commence par la dernière victoire récente, toutes équipes', () => {
    const defeat = match({})
    const win = match({ id: 2, kickoff_at: '2026-12-12T13:00:00Z', score_for: 5 }, 'U15 A')
    const older = match({ id: 3, kickoff_at: '2026-12-06T13:00:00Z', score_for: 4 })
    expect(welcomeNews([older, defeat, win], [], [], 'Seniors A', now).result).toEqual({ match: win, isWin: true })
  })

  it('à défaut, donne le dernier résultat de l’équipe première', () => {
    const oldWin = match({ id: 2, kickoff_at: '2026-10-01T13:00:00Z', score_for: 5 })
    const other = match({ id: 3, kickoff_at: '2026-12-13T13:00:00Z' }, 'Seniors F')
    const first = match({ id: 4 })
    const noScore = match({ id: 5, kickoff_at: '2026-12-19T13:00:00Z', score_for: null })
    expect(welcomeNews([oldWin, other, first, noScore], [], [], 'Seniors A', now).result).toEqual({ match: first, isWin: false })
  })

  it('donne le rang de l’équipe première et supporte l’absence de données', () => {
    const row = { rank: 4, name: 'FC Bogny', isClub: true, points: 20 }
    const standing = { teamName: 'Seniors A', competition: 'R1', rows: [row] } as unknown as TeamStanding
    expect(welcomeNews([], [], [standing], 'Seniors A', now).rank?.row.rank).toBe(4)
    expect(welcomeNews([], [], [], 'Seniors A', now)).toEqual({ result: null, next: null, rank: null })
  })
})
