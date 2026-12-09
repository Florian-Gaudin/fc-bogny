import { Link } from 'react-router'
import { uiStyles } from '../../components/ui/styles'
import { MODULES } from '../../config/modules'
import { useAuth } from '../auth/authContext'
import styles from './ModuleTiles.module.css'

/** Modules disponibles d'abord, ceux « Bientôt » en retrait. */
export function ModuleTiles() {
  const { isStaff } = useAuth()
  const visible = MODULES.filter((m) => !m.staffOnly || isStaff)
  const modules = [...visible.filter((m) => m.ready), ...visible.filter((m) => !m.ready)]
  return (
    <section aria-labelledby="modules-title">
      <div className={uiStyles.sectionHeader}>
        <h2 id="modules-title" className={uiStyles.sectionTitle}>
          L’app du club
        </h2>
      </div>
      <ul className={styles.grid}>
        {modules.map(({ path, label, description, icon: Icon, ready }) => (
          <li key={path}>
            <Link to={path} className={ready ? styles.tile : `${styles.tile} ${styles.soonTile}`}>
              <span className={styles.icon}>
                <Icon size={22} strokeWidth={2.2} aria-hidden="true" />
              </span>
              <span className={styles.text}>
                {!ready && <span className={styles.soon}>Bientôt</span>}
                <span className={styles.label}>{label}</span>
                <span className={styles.description}>{description}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
