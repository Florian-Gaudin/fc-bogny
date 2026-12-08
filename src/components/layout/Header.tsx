import { Link } from 'react-router'
import { useClubIdentity } from '../../features/club/api'
import { ClubLogo } from '../ClubLogo'
import styles from './Header.module.css'

export function Header() {
  const club = useClubIdentity()
  return (
    <header className={styles.header}>
      <Link to="/" className={styles.brand} aria-label={`${club.name} — accueil`}>
        <ClubLogo height={36} alt="" />
        <span className={styles.name}>{club.shortName}</span>
      </Link>
    </header>
  )
}
