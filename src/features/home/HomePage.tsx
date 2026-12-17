import { useEffect } from 'react'
import { FormStrip } from './FormStrip'
import { HomeHero } from './HomeHero'
import { ModuleTiles } from './ModuleTiles'
import { StandingsSummary } from '../standings/StandingsSummary'
import { useClubIdentity } from '../club/api'
import { ClubLife } from '../news/ClubLife'
import styles from './HomePage.module.css'

export function HomePage() {
  const club = useClubIdentity()
  useEffect(() => {
    document.title = club.name
  }, [club.name])

  return (
    <div className={styles.page}>
      <HomeHero />
      <ClubLife />
      <FormStrip />
      <StandingsSummary />
      <ModuleTiles />
    </div>
  )
}
