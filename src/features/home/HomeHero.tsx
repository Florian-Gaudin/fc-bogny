import type { ReactNode } from 'react'
import { uiStyles } from '../../components/ui/styles'
import { useNow } from '../../lib/useNow'
import { useClubIdentity } from '../club/api'
import { useUpcomingMatches } from '../matches/api'
import { matchdayHeadline } from './headline'
import { UpcomingMatches } from './UpcomingMatches'
import styles from './HomeHero.module.css'

/** Haut de l'accueil, façon soir de match : accroche du jour, actus, puis affiche des prochains matchs. */
export function HomeHero({ news }: { news?: ReactNode }) {
  const club = useClubIdentity()
  const now = useNow(60_000)
  const { data } = useUpcomingMatches()
  const next = data?.[0] ? new Date(data[0].kickoff_at) : null

  return (
    <section className={`${uiStyles.night} ${styles.hero}`} aria-labelledby="home-title">
      <div className={styles.hello}>
        <p className={styles.kicker}>
          {club.name} · depuis {club.foundedYear}
        </p>
        <h1 id="home-title" className={styles.headline}>
          {matchdayHeadline(next, now, club.shortName)}
        </h1>
      </div>
      {news}
      <UpcomingMatches />
    </section>
  )
}
