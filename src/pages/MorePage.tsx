import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { MODULES } from '../config/modules'
import styles from './SimplePage.module.css'

export function MorePage() {
  return (
    <section className={styles.stack}>
      <h1 className={styles.title}>Plus</h1>
      <ul className={styles.list}>
        {MODULES.map(({ path, label, description, icon: Icon, ready }) => (
          <li key={path}>
            <Link to={path} className={styles.row}>
              <Icon size={22} aria-hidden="true" />
              <span className={styles.rowText}>
                <span className={styles.rowLabel}>{label}</span>
                <span className={styles.rowDescription}>{ready ? description : `${description} · bientôt`}</span>
              </span>
              <ChevronRight size={20} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
