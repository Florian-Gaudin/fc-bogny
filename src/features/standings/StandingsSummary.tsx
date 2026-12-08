import { Link } from 'react-router'
import { ChevronRight, Trophy } from 'lucide-react'
import { ordinal } from '../fff/fff'
import { clubRow, useStandings } from './api'
import styles from './StandingsSummary.module.css'

/** Accueil : position du club dans chaque championnat. */
export function StandingsSummary() {
  const { data } = useStandings()
  const lines = (data ?? []).map((s) => ({ s, row: clubRow(s) })).filter((x) => x.row)
  if (lines.length === 0) return null

  return (
    <section className={styles.section} aria-labelledby="summary-title">
      <div className={styles.header}>
        <h2 id="summary-title" className={styles.title}>
          Classements
        </h2>
        <Link to="/classements" className={styles.all}>
          Tout voir
        </Link>
      </div>
      <ul className={styles.list}>
        {lines.map(({ s, row }) => (
          <li key={s.team_id}>
            <Link to={`/classements?equipe=${s.team_id}`} className={styles.item}>
              <span className={styles.rank}>
                <Trophy size={16} aria-hidden="true" />
                {ordinal(row!.rank)}
              </span>
              <span className={styles.main}>
                <span className={styles.team}>{s.teamName}</span>
                <span className={styles.comp}>{s.competition}</span>
              </span>
              <span className={styles.pts}>{row!.points} pts</span>
              <ChevronRight size={18} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
