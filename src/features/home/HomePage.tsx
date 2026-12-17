import { useEffect } from 'react'
import { FormStrip } from './FormStrip'
import { HomeHero } from './HomeHero'
import { MyTeam } from './MyTeam'
import { YourTurn } from './YourTurn'
import { StandingsSummary } from '../standings/StandingsSummary'
import { useAuth } from '../auth/authContext'
import { useClubIdentity } from '../club/api'
import { ClubLife } from '../news/ClubLife'
import styles from './HomePage.module.css'

export function HomePage() {
  const club = useClubIdentity()
  const { isStaff } = useAuth()
  useEffect(() => {
    document.title = club.name
  }, [club.name])

  return (
    <div className={styles.page}>
      <HomeHero />
      <ClubLife />
      <FormStrip />
      <StandingsSummary />
      {/* Un dirigeant voit d'abord ce qu'il a à faire ; les autres, leur équipe */}
      {isStaff ? (
        <>
          <YourTurn />
          <MyTeam />
        </>
      ) : (
        <>
          <MyTeam />
          <YourTurn />
        </>
      )}
    </div>
  )
}
