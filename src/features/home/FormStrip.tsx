import { Link } from 'react-router'
import { uiStyles } from '../../components/ui/styles'
import { formatShortDay } from '../../lib/dates'
import { useClubIdentity } from '../club/api'
import { matchOutcome, usePastMatches, type MatchWithTeam } from '../matches/api'
import { matchSides } from '../matches/format'
import styles from './FormStrip.module.css'

const LABELS = { V: 'victoire', N: 'nul', D: 'défaite' } as const

/** La forme de l'équipe première : ses 5 derniers résultats, du plus ancien au plus récent. */
export function FormStrip() {
  const club = useClubIdentity()
  const { data } = usePastMatches()
  const played = (data ?? []).filter((m) => m.status === 'joue' && matchOutcome(m) !== null)
  const firstTeam = played.find((m) => m.team?.name === club.firstTeamName)?.team ?? played[0]?.team
  if (!firstTeam) return null
  const recent = played.filter((m) => m.team_id === firstTeam.id).slice(0, 5)
  const last = recent[0]
  if (!last) return null
  const ordered = [...recent].reverse()

  return (
    <section aria-labelledby="form-title">
      <div className={uiStyles.sectionHeader}>
        <h2 id="form-title" className={uiStyles.sectionTitle}>
          La forme · {firstTeam.name}
        </h2>
        <Link to={`/matchs?vue=resultats&equipe=${firstTeam.id}`} className={uiStyles.sectionLink}>
          Résultats
        </Link>
      </div>
      <div className={styles.card}>
        <ol className={styles.form} aria-label="5 derniers résultats, du plus ancien au plus récent">
          {ordered.map((m) => (
            <FormItem key={m.id} match={m} latest={m.id === last.id} clubName={club.shortName} />
          ))}
        </ol>
        <p className={styles.last}>
          <span>
            Dernier : <strong>{scoreLine(last, club.shortName)}</strong>
          </span>
          <span className={styles.date}>{formatShortDay(new Date(last.kickoff_at))}</span>
        </p>
      </div>
    </section>
  )
}

function scoreLine(m: MatchWithTeam, clubName: string): string {
  const [home, away] = matchSides(m, clubName)
  const [h, a] = m.is_home ? [m.score_for, m.score_against] : [m.score_against, m.score_for]
  return `${home} ${h}–${a} ${away}`
}

function FormItem({ match, latest, clubName }: { match: MatchWithTeam; latest: boolean; clubName: string }) {
  const outcome = matchOutcome(match)!
  return (
    <li className={styles.item} title={scoreLine(match, clubName)}>
      <span className={`${styles.pill} ${styles[outcome]} ${latest ? styles.latest : ''}`} aria-hidden="true">
        {outcome}
      </span>
      <span className={`${styles.score} num`} aria-hidden="true">
        {match.score_for}–{match.score_against}
      </span>
      <span className="visually-hidden">
        {LABELS[outcome]} {match.score_for} à {match.score_against} contre {match.opponent}
      </span>
    </li>
  )
}
