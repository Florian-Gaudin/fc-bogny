import { useEffect } from 'react'
import { FormStrip } from './FormStrip'
import { HomeHero } from './HomeHero'
import { MyTeam } from './MyTeam'
import { Pile } from './Pile'
import { YourTurn } from './YourTurn'
import { TeamsSummary } from '../standings/StandingsSummary'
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
      <HomeHero news={<ClubLife />} />
      {/* Les blocs du bas glissent l'un sur l'autre ; « À toi de jouer » ferme la pile */}
      <Pile>
        {/* Les couleurs de l'écusson, de haut en bas : bleu, rouge, blanc, rouge */}
        <FormStrip />
        <MyTeam />
        <TeamsSummary />
        <YourTurn />
      </Pile>
    </div>
  )
}
