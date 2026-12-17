import { Link } from 'react-router'
import { TeamCrest } from '../../components/TeamCrest'
import { formatClock, formatShortDay } from '../../lib/dates'
import { useNow } from '../../lib/useNow'
import { useAuth } from '../auth/authContext'
import { useClubIdentity } from '../club/api'
import { MATCH_DISPLAY_WINDOW_MS, matchOutcome, type MatchWithTeam } from './api'
import { matchSides } from './format'
import styles from './MatchesPage.module.css'
import { venueLabel } from './venue'

const OUTCOME_LABELS = { V: 'Victoire', N: 'Match nul', D: 'Défaite' } as const

/** « sam. 12 déc. » → jour, numéro, mois. */
function dateParts(date: Date): [string, string, string] {
  const [weekday = '', day = '', ...month] = formatShortDay(date).split(' ')
  return [weekday, day, month.join(' ')]
}

/** Match à venir, en billet : date dans un bloc (rouge à domicile), heure en grand. */
export function MatchTicket({ match, showTeam }: { match: MatchWithTeam; showTeam: boolean }) {
  const kickoff = new Date(match.kickoff_at)
  const [weekday, day, month] = dateParts(kickoff)
  const venue = venueLabel(match.venue_name, match.venue_address)
  const stopped = match.status === 'reporte' ? 'Reporté' : match.status === 'annule' ? 'Annulé' : null

  return (
    <article className={match.is_home ? `${styles.ticket} ${styles.home}` : styles.ticket}>
      <span className={styles.date} aria-hidden="true">
        <span>{weekday}</span>
        <strong className="num">{day}</strong>
        <span>{month}</span>
      </span>
      <div className={styles.body}>
        <p className={styles.line}>
          {showTeam && match.team && <span className={styles.teamBadge}>{match.team.name}</span>}
          {stopped ? <span className={styles.flag}>{stopped}</span> : <span className={`${styles.time} num`}>{formatClock(kickoff)}</span>}
        </p>
        <p className={styles.opponent}>
          <TeamCrest name={match.opponent} src={match.opponent_logo} size={30} />
          <span>
            <span className="visually-hidden">{formatShortDay(kickoff)} : </span>
            {match.is_home ? 'Reçoit' : 'Va à'} {match.opponent}
          </span>
        </p>
        <p className={styles.where}>
          {match.is_home ? 'À domicile' : 'À l’extérieur'}
          {venue && ` · ${venue}`}
          {match.competition && ` · ${match.competition}`}
        </p>
      </div>
    </article>
  )
}

/** Résultat : score en grand, bande de couleur et lettre V / N / D (jamais la couleur seule). */
export function MatchResult({ match, showTeam }: { match: MatchWithTeam; showTeam: boolean }) {
  const club = useClubIdentity()
  const { isStaff } = useAuth()
  const now = useNow(60_000)
  const kickoff = new Date(match.kickoff_at)
  // Match passé dont personne n'a donné le score (amical, la FFF ne le publie pas)
  const missingScore = match.status === 'prevu' && kickoff.getTime() < now.getTime() - MATCH_DISPLAY_WINDOW_MS
  const [home, away] = matchSides(match, club.shortName)
  const outcome = match.status === 'joue' ? matchOutcome(match) : null
  const [homeScore, awayScore] = match.is_home ? [match.score_for, match.score_against] : [match.score_against, match.score_for]
  const stopped = match.status === 'reporte' ? 'Reporté' : match.status === 'annule' ? 'Annulé' : null

  return (
    <article className={styles.result}>
      <span className={`${styles.edge} ${outcome ? styles[`e${outcome}`] : ''}`} aria-hidden="true" />
      <div className={styles.resultBody}>
        <p className={styles.board}>
          <span className={match.is_home ? styles.us : undefined}>{home}</span>
          <strong className={`${styles.bigScore} num`}>{outcome ? `${homeScore} – ${awayScore}` : '–'}</strong>
          <span className={match.is_home ? undefined : styles.us}>{away}</span>
        </p>
        <p className={styles.meta}>
          {showTeam && match.team && <span className={styles.teamBadge}>{match.team.name}</span>}
          <span>{formatShortDay(kickoff)}</span>
          {stopped && <span className={styles.flag}>{stopped}</span>}
          {missingScore &&
            (isStaff ? (
              <Link to={`/admin/matchs/${match.id}?score`} className={styles.scoreLink}>
                Saisir le score
              </Link>
            ) : (
              <span>Score non renseigné</span>
            ))}
        </p>
      </div>
      {outcome && (
        <span className={`${styles.outcome} ${styles[`o${outcome}`]}`}>
          <span aria-hidden="true">{outcome}</span>
          <span className="visually-hidden">{OUTCOME_LABELS[outcome]}</span>
        </span>
      )}
    </article>
  )
}
