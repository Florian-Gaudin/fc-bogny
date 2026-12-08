import { Link } from 'react-router'
import { usePastMatches } from '../matches/api'
import { MatchListItem } from '../matches/MatchListItem'
import listStyles from '../matches/MatchesPage.module.css'
import styles from '../standings/StandingsSummary.module.css'

/** Accueil : les 3 derniers résultats du club. */
export function LastResults() {
  const { data } = usePastMatches()
  const results = (data ?? []).filter((m) => m.status === 'joue').slice(0, 3)
  if (results.length === 0) return null

  return (
    <section className={styles.section} aria-labelledby="results-title">
      <div className={styles.header}>
        <h2 id="results-title" className={styles.title}>
          Derniers résultats
        </h2>
        <Link to="/matchs?vue=resultats" className={styles.all}>
          Tout voir
        </Link>
      </div>
      <ul className={listStyles.list}>
        {results.map((m) => (
          <li key={m.id}>
            <MatchListItem match={m} />
          </li>
        ))}
      </ul>
    </section>
  )
}
