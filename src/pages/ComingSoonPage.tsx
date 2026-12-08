import { Construction } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { MODULES } from '../config/modules'
import styles from './SimplePage.module.css'

export function ComingSoonPage() {
  const { pathname } = useLocation()
  const module = MODULES.find((m) => pathname.startsWith(m.path))
  return (
    <section className={styles.center}>
      <span className={styles.icon}>
        <Construction size={32} aria-hidden="true" />
      </span>
      <h1 className={styles.title}>{module?.label ?? 'Bientôt disponible'}</h1>
      <p className={styles.text}>Ce module arrive très bientôt dans l’app du club.</p>
      <Link to="/" className={styles.button}>Retour à l’accueil</Link>
    </section>
  )
}
