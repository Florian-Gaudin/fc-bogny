import type { StandingRow } from '../fff/fff'

export interface Gap {
  /** Écart en points, toujours positif ou nul. */
  points: number
  label: string
}

const nth = (rank: number) => (rank === 1 ? '1er' : `${rank}e`)

/**
 * Les deux écarts qui comptent pour le club : avec le leader et avec l'équipe juste devant.
 * Leader : son avance sur le 2e. 2e : l'écart avec le leader et l'avance sur le 3e.
 */
export function clubGaps(rows: StandingRow[]): Gap[] {
  const i = rows.findIndex((r) => r.isClub)
  const club = rows[i]
  if (!club) return []
  const leader = rows[0]!
  const above = rows[i - 1]
  const below = rows[i + 1]
  const gaps: Gap[] = []

  if (i === 0) {
    if (below) gaps.push({ points: club.points - below.points, label: `d’avance sur le ${nth(below.rank)}, ${below.name}` })
    return gaps
  }
  gaps.push({ points: leader.points - club.points, label: `du leader, ${leader.name}` })
  if (above && above !== leader) gaps.push({ points: above.points - club.points, label: `du ${nth(above.rank)}, ${above.name}` })
  else if (below) gaps.push({ points: club.points - below.points, label: `d’avance sur le ${nth(below.rank)}, ${below.name}` })
  return gaps
}
