import { Link } from 'react-router'
import { MODULES } from '../../config/modules'
import styles from './ModuleTiles.module.css'

export function ModuleTiles() {
  return (
    <section aria-labelledby="modules-title" className={styles.section}>
      <h2 id="modules-title" className={styles.title}>L’app du club</h2>
      <ul className={styles.grid}>
        {MODULES.map(({ path, label, description, icon: Icon, ready }) => (
          <li key={path}>
            <Link to={path} className={styles.tile}>
              <span className={styles.icon}>
                <Icon size={26} strokeWidth={2.2} aria-hidden="true" />
              </span>
              <span className={styles.label}>{label}</span>
              <span className={styles.description}>{description}</span>
              {!ready && <span className={styles.soon}>Bientôt</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
