import { CalendarCheck, Link2, LogIn, Newspaper, RefreshCw, Shirt, CalendarDays, UserCog, UserRound, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { Page, PageHeader } from '../components/ui'
import { uiStyles } from '../components/ui/styles'
import type { AppModule } from '../config/modules'
import { useAuth } from '../features/auth/authContext'
import { useModules } from '../features/auth/useModules'
import styles from './MorePage.module.css'

interface Shortcut {
  path: string
  label: string
  icon: LucideIcon
}

const MINE = ['/carte', '/installer']
const MANAGE = ['/reglages', '/guide', '/vestiaire']

/** Tout ce que le compte peut ouvrir, en icônes, rangé en trois groupes. */
export function MorePage() {
  const { available, session, isStaff } = useAuth()
  const modules = useModules()
  const pick = (paths: string[]): AppModule[] => modules.filter((m) => paths.includes(m.path))

  const mine: Shortcut[] = [
    ...(available ? [session ? { path: '/compte', label: 'Mon compte', icon: UserRound } : { path: '/connexion', label: 'Connexion', icon: LogIn }] : []),
    ...pick(MINE),
    { path: '/calendrier', label: 'Mon agenda', icon: CalendarCheck },
  ]
  const club = modules.filter((m) => ![...MINE, ...MANAGE, '/calendrier'].includes(m.path))
  const manage: Shortcut[] = isStaff
    ? [
        { path: '/admin/comptes', label: 'Comptes', icon: UserCog },
        { path: '/admin/invitations', label: 'Inviter', icon: Link2 },
        { path: '/admin/actus', label: 'Écrire une actu', icon: Newspaper },
        { path: '/admin/matchs', label: 'Matchs', icon: CalendarDays },
        { path: '/admin/equipes', label: 'Équipes', icon: Shirt },
        { path: '/admin/fff', label: 'Synchro FFF', icon: RefreshCw },
        ...pick(MANAGE),
      ]
    : []

  return (
    <Page>
      <PageHeader title="Plus" />
      <Group title="Moi" items={mine} />
      <Group title="Le club" items={club} />
      {manage.length > 0 && <Group title="Gestion" items={manage} />}
    </Page>
  )
}

function Group({ title, items }: { title: string; items: Shortcut[] }) {
  return (
    <section>
      <div className={uiStyles.sectionHeader}>
        <h2 className={uiStyles.sectionTitle}>{title}</h2>
      </div>
      <ul className={styles.grid}>
        {items.map(({ path, label, icon: Icon }) => (
          <li key={path}>
            <Link to={path} className={styles.item}>
              <span className={styles.icon}>
                <Icon size={28} strokeWidth={2} aria-hidden="true" />
              </span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
