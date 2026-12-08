import { useEffect } from 'react'
import { IdentityBanner } from './IdentityBanner'
import { LastResults } from './LastResults'
import { ModuleTiles } from './ModuleTiles'
import { UpcomingMatches } from './UpcomingMatches'
import { StandingsSummary } from '../standings/StandingsSummary'
import { useClubIdentity } from '../club/api'
import styles from './HomePage.module.css'

export function HomePage() {
  const club = useClubIdentity()
  useEffect(() => {
    document.title = club.name
  }, [club.name])

  return (
    <div className={styles.page}>
      <IdentityBanner />
      <UpcomingMatches />
      <LastResults />
      <StandingsSummary />
      <ModuleTiles />
    </div>
  )
}
