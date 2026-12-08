import { Link } from 'react-router'
import styles from './SimplePage.module.css'

export function NotFoundPage() {
  return (
    <section className={styles.center}>
      <h1 className={styles.title}>Page introuvable</h1>
      <p className={styles.text}>Ce lien ne mène nulle part. Il a peut-être été mal copié.</p>
      <Link to="/" className={styles.button}>Retour à l’accueil</Link>
    </section>
  )
}
