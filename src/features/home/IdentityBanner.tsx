import { MapPin } from 'lucide-react'
import { ClubLogo } from '../../components/ClubLogo'
import { useClubIdentity } from '../club/api'
import styles from './IdentityBanner.module.css'

export function IdentityBanner() {
  const club = useClubIdentity()
  return (
    <section className={styles.banner} aria-labelledby="club-name">
      <div className={styles.diagonal} aria-hidden="true" />
      <div className={styles.text}>
        <p className={styles.since}>Depuis {club.foundedYear}</p>
        <h1 id="club-name" className={styles.name}>{club.name}</h1>
        <p className={styles.team}>
          Équipe première — <strong>{club.firstTeamCompetition}</strong>
        </p>
        <p className={styles.stadium}>
          <MapPin size={16} aria-hidden="true" />
          {club.stadiumName}
        </p>
      </div>
      <ClubLogo height={124} className={styles.logo} alt={`Écusson du ${club.name}`} />
    </section>
  )
}
