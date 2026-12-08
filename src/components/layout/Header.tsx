import { Link } from 'react-router'
import { LogIn } from 'lucide-react'
import { useAuth } from '../../features/auth/authContext'
import { initials } from '../../features/auth/roles'
import { useClubIdentity } from '../../features/club/api'
import { ClubLogo } from '../ClubLogo'
import styles from './Header.module.css'

export function Header() {
  const club = useClubIdentity()
  const { available, session, profile, user } = useAuth()
  return (
    <header className={styles.header}>
      <Link to="/" className={styles.brand} aria-label={`${club.name} — accueil`}>
        <ClubLogo height={36} alt="" />
        <span className={styles.name}>{club.shortName}</span>
      </Link>
      {available &&
        (session ? (
          <Link to="/compte" className={styles.avatar} aria-label="Mon compte">
            {initials({ ...profile, email: user?.email })}
          </Link>
        ) : (
          <Link to="/connexion" className={styles.login}>
            <LogIn size={18} aria-hidden="true" />
            Connexion
          </Link>
        ))}
    </header>
  )
}
