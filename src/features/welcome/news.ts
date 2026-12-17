import type { StandingRow } from '../fff/fff'
import { matchOutcome, type MatchWithTeam } from '../matches/api'
import { clubRow, type TeamStanding } from '../standings/api'

const RECENT_MS = 21 * 86_400_000

export interface WelcomeNews {
  /** Dernière victoire récente, toutes équipes ; à défaut le dernier résultat de l'équipe première. */
  result: { match: MatchWithTeam; isWin: boolean } | null
  next: MatchWithTeam | null
  rank: { teamName: string; row: StandingRow; competition: string } | null
}

/** Les nouvelles du club à montrer en accueil : on commence par une bonne nouvelle quand il y en a une. */
export function welcomeNews(
  past: MatchWithTeam[],
  upcoming: MatchWithTeam[],
  standings: TeamStanding[],
  firstTeamName: string,
  now: Date,
): WelcomeNews {
  const played = past
    .filter((m) => m.status === 'joue' && matchOutcome(m) !== null)
    .sort((a, b) => Date.parse(b.kickoff_at) - Date.parse(a.kickoff_at))
  const win = played.find((m) => matchOutcome(m) === 'V' && now.getTime() - Date.parse(m.kickoff_at) <= RECENT_MS)
  const last = win ?? played.find((m) => m.team?.name === firstTeamName) ?? played[0]
  const standing = standings.find((s) => s.teamName === firstTeamName)
  const row = standing && clubRow(standing)
  return {
    result: last ? { match: last, isWin: matchOutcome(last) === 'V' } : null,
    next: upcoming[0] ?? null,
    rank: standing && row ? { teamName: standing.teamName, row, competition: standing.competition } : null,
  }
}
