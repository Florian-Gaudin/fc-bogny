import { formatShortDay, formatTime } from '../../lib/dates'
import { useClubIdentity } from '../club/api'
import { matchOutcome, type MatchWithTeam } from './api'
import { matchSides } from './format'
import styles from './MatchesPage.module.css'

const OUTCOME_LABELS = { V: 'Victoire', N: 'Match nul', D: 'Défaite' } as const

/** Ligne de match : date, affiche, score ou heure, badge V / N / D. */
export function MatchListItem({ match, showTeam = true }: { match: MatchWithTeam; showTeam?: boolean }) {
  const club = useClubIdentity()
  const kickoff = new Date(match.kickoff_at)
  const [home, away] = matchSides(match, club.shortName)
  const outcome = match.status === 'joue' ? matchOutcome(match) : null
  const [homeScore, awayScore] = match.is_home ? [match.score_for, match.score_against] : [match.score_against, match.score_for]

  return (
    <div className={styles.item}>
      <span className={styles.when}>
        <strong>{formatShortDay(kickoff)}</strong>
        {match.status === 'prevu' && formatTime(kickoff)}
      </span>
      <span className={styles.main}>
        <span className={styles.teams}>
          <span className={match.is_home ? styles.us : undefined}>{home}</span>
          <span className={styles.score}>
            {outcome ? `${homeScore} – ${awayScore}` : '–'}
          </span>
          <span className={match.is_home ? undefined : styles.us}>{away}</span>
        </span>
        <span className={styles.meta}>
          {showTeam && match.team && <span className={styles.teamBadge}>{match.team.name}</span>}
          {match.competition && <span>{match.competition}</span>}
          {match.status === 'reporte' && <span className={styles.flag}>Reporté</span>}
          {match.status === 'annule' && <span className={styles.flag}>Annulé</span>}
        </span>
      </span>
      {outcome && (
        <span className={`${styles.outcome} ${styles[`o${outcome}`]}`} title={OUTCOME_LABELS[outcome]}>
          <span aria-hidden="true">{outcome}</span>
          <span className="visually-hidden">{OUTCOME_LABELS[outcome]}</span>
        </span>
      )}
    </div>
  )
}
