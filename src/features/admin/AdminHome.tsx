import { Link } from 'react-router'
import { BookOpen, CalendarDays, ChevronRight, Link2, Newspaper, RefreshCw, Shirt, UserCog, Users } from 'lucide-react'
import { Page, PageHeader } from '../../components/ui'
import { RequireStaff } from '../auth/guards'
import styles from './admin.module.css'

const SECTIONS = [
  { to: '/admin/actus', label: 'Actus', hint: 'Écrire, publier, partager sur les réseaux', icon: Newspaper },
  { to: '/admin/matchs', label: 'Matchs', hint: 'Créer, modifier, importer le calendrier', icon: CalendarDays },
  { to: '/admin/fff', label: 'Synchroniser avec la FFF', hint: 'Dates, horaires et scores officiels', icon: RefreshCw },
  { to: '/admin/equipes', label: 'Équipes', hint: 'Seniors, jeunes… et leur championnat', icon: Shirt },
  { to: '/effectifs', label: 'Effectifs', hint: 'Joueurs, parents, contacts et équipes', icon: Users },
  { to: '/admin/comptes', label: 'Comptes', hint: 'Rôles, cartes, accès, suspension', icon: UserCog },
  { to: '/admin/invitations', label: 'Inviter', hint: 'Créer un lien pour rejoindre l’app', icon: Link2 },
  { to: '/guide', label: 'Guide', hint: 'Le mode d’emploi de l’app, sur une page', icon: BookOpen },
]

export function Component() {
  return (
    <RequireStaff>
      <Page>
        <PageHeader title="Administration" subtitle="Gestion du club" back={{ to: '/compte', label: 'Mon compte' }} />
        <ul className={styles.tiles}>
          {SECTIONS.map(({ to, label, hint, icon: Icon }) => (
            <li key={to}>
              <Link to={to} className={styles.tile}>
                <span className={styles.tileIcon}>
                  <Icon size={24} aria-hidden="true" />
                </span>
                <span className={styles.tileText}>
                  <span className={styles.tileLabel}>{label}</span>
                  <span className={styles.tileHint}>{hint}</span>
                </span>
                <ChevronRight size={20} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </Page>
    </RequireStaff>
  )
}
