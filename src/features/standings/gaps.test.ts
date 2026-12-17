import type { StandingRow } from '../fff/fff'
import { clubGaps } from './gaps'

const row = (rank: number, name: string, points: number, isClub = false): StandingRow => ({
  rank, name, points, isClub, played: 10, won: 0, drawn: 0, lost: 0, forfeits: 0, gf: 0, ga: 0, diff: 0, penalty: 0, withdrawn: false,
})

describe('clubGaps', () => {
  it('donne l’écart avec le leader et avec l’équipe juste devant', () => {
    const rows = [row(1, 'Sedan', 36), row(5, 'Epernay', 19), row(6, 'Uckange', 19), row(7, 'Bogny FC', 17, true), row(8, 'Marnaval', 14)]
    expect(clubGaps(rows)).toEqual([
      { points: 19, label: 'du leader, Sedan' },
      { points: 2, label: 'du 6e, Uckange' },
    ])
  })

  it('en 2e position, donne l’avance sur le 3e', () => {
    const rows = [row(1, 'Bourg', 19), row(2, 'Bogny FC', 14, true), row(3, 'Tournes', 10)]
    expect(clubGaps(rows)).toEqual([
      { points: 5, label: 'du leader, Bourg' },
      { points: 4, label: 'd’avance sur le 3e, Tournes' },
    ])
  })

  it('en tête, donne l’avance sur le 2e', () => {
    expect(clubGaps([row(1, 'Bogny FC', 24, true), row(2, 'Tournes', 18)])).toEqual([{ points: 6, label: 'd’avance sur le 2e, Tournes' }])
  })

  it('sans le club, ne donne rien', () => {
    expect(clubGaps([row(1, 'Sedan', 36)])).toEqual([])
  })
})
