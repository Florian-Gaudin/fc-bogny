import { Link } from 'react-router'
import { ChevronRight } from 'lucide-react'
import { uiStyles } from '../../components/ui/styles'
import { useClubIdentity } from '../club/api'
import { ordinal } from '../fff/fff'
import { clubRow, rowsAroundClub, useStandings, type TeamStanding } from './api'
import styles from './StandingsSummary.module.css'

/** Accueil : le club au milieu de ses voisins (équipe première), puis la place des autres équipes. */
export function StandingsSummary() {
  const club = useClubIdentity()
  const { data } = useStandings()
  const withClub = (data ?? []).filter((s) => clubRow(s))
  if (withClub.length === 0) return null
  const main = withClub.find((s) => s.teamName === club.firstTeamName) ?? withClub[0]!
  const others = withClub.filter((s) => s !== main)

  return (
    <section aria-labelledby="summary-title">
      <div className={uiStyles.sectionHeader}>
        <h2 id="summary-title" className={uiStyles.sectionTitle}>
          Classement
        </h2>
        <Link to="/classements" className={uiStyles.sectionLink}>
          Tout voir
        </Link>
      </div>
      <MiniTable standing={main} clubName={club.shortName} />
      {others.length > 0 && (
        <ul className={styles.others} aria-label="Les autres équipes">
          {others.map((s) => {
            const row = clubRow(s)!
            return (
              <li key={s.team_id}>
                <Link to={`/classements?equipe=${s.team_id}`} className={styles.other}>
                  <span className={`${styles.otherRank} num`}>{ordinal(row.rank)}</span>
                  <span className={styles.otherMain}>
                    <span className={styles.otherTeam}>{s.teamName}</span>
                    <span className={styles.otherComp}>{s.competition}</span>
                  </span>
                  <span className={`${styles.otherPts} num`}>
                    {row.points} <small>pts</small>
                  </span>
                  <ChevronRight size={18} aria-hidden="true" />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function MiniTable({ standing, clubName }: { standing: TeamStanding; clubName: string }) {
  const rows = rowsAroundClub(standing.rows)
  return (
    <div className={styles.table}>
      <span className={styles.tableHead}>
        <span className={styles.tableComp}>{[standing.competition, standing.poule].filter(Boolean).join(' · ')}</span>
        {standing.matchday && <span className={styles.tableDay}>{ordinal(standing.matchday)} journée</span>}
      </span>
      <span className={styles.rows} role="table" aria-label={`Classement ${standing.teamName}`}>
        <span className="visually-hidden" role="row">
          <span role="columnheader">Rang</span>
          <span role="columnheader">Équipe</span>
          <span role="columnheader">Matchs joués</span>
          <span role="columnheader">Points</span>
        </span>
        {rows.map((r) => (
          <span key={r.rank + r.name} role="row" className={r.isClub ? `${styles.row} ${styles.us}` : styles.row}>
            <span role="cell" className={`${styles.rank} num`}>
              {r.rank}
            </span>
            <span role="cell" className={styles.name}>
              {r.isClub ? clubName : r.name}
            </span>
            <span role="cell" className={styles.played}>
              {r.played} j.
            </span>
            <span role="cell" className={`${styles.pts} num`}>
              {r.points}
            </span>
          </span>
        ))}
      </span>
    </div>
  )
}
