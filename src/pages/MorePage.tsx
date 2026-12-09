import { CalendarCheck, ChevronRight, LogIn, Settings, UserRound, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { Page, PageHeader } from '../components/ui'
import { MODULES } from '../config/modules'
import { useAuth } from '../features/auth/authContext'
import styles from './SimplePage.module.css'

interface Row {
  path: string
  label: string
  description: string
  icon: LucideIcon
}

export function MorePage() {
  const { available, session, isStaff } = useAuth()

  const club: Row[] = [{ path: '/calendrier', label: 'Calendrier du club', description: 'S’abonner dans son agenda', icon: CalendarCheck }]
  const account: Row[] = available
    ? session
      ? [
          { path: '/compte', label: 'Mon compte', description: 'Profil, rôle, déconnexion', icon: UserRound },
          ...(isStaff ? [{ path: '/admin', label: 'Administration', description: 'Matchs, équipes, membres', icon: Settings }] : []),
        ]
      : [{ path: '/connexion', label: 'Se connecter', description: 'Avec un code reçu par e-mail', icon: LogIn }]
    : []
  const modules: Row[] = MODULES.filter((m) => !m.staffOnly || isStaff).map((m) => ({ ...m, description: m.ready ? m.description : `${m.description} · bientôt` }))

  return (
    <Page>
      <PageHeader title="Plus" subtitle="Ton compte, le calendrier et tous les modules du club." />
      {[account, club, modules]
        .filter((group) => group.length > 0)
        .map((group, i) => (
          <ul key={i} className={styles.list}>
            {group.map(({ path, label, description, icon: Icon }) => (
              <li key={path}>
                <Link to={path} className={styles.row}>
                  <Icon size={22} aria-hidden="true" />
                  <span className={styles.rowText}>
                    <span className={styles.rowLabel}>{label}</span>
                    <span className={styles.rowDescription}>{description}</span>
                  </span>
                  <ChevronRight size={20} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        ))}
    </Page>
  )
}
