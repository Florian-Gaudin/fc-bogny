import { NavLink } from 'react-router'
import { ClipboardList, Coffee, House, IdCard, Menu, type LucideIcon } from 'lucide-react'
import styles from './BottomNav.module.css'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

const ITEMS: NavItem[] = [
  { to: '/', label: 'Accueil', icon: House, end: true },
  { to: '/compo', label: 'Compo', icon: ClipboardList },
  { to: '/buvette', label: 'Buvette', icon: Coffee },
  { to: '/carte', label: 'Ma carte', icon: IdCard },
  { to: '/plus', label: 'Plus', icon: Menu },
]

export function BottomNav() {
  return (
    <nav className={styles.nav} aria-label="Navigation principale">
      <ul className={styles.list}>
        {ITEMS.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink to={to} end={end} className={({ isActive }) => (isActive ? `${styles.link} ${styles.active}` : styles.link)}>
              <span className={styles.pill}>
                <Icon size={22} strokeWidth={2.2} aria-hidden="true" />
              </span>
              <span className={styles.label}>{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
