import { useRouteError } from 'react-router'
import { RefreshCw, TriangleAlert } from 'lucide-react'
import styles from './SimplePage.module.css'

/** Remplace l'écran technique de React Router par un message compréhensible. */
export function RouteErrorPage() {
  const error = useRouteError()
  const message = error instanceof Error ? error.message : String(error ?? '')
  // Après une mise à jour de l'app, une page ouverte peut réclamer un fichier qui n'existe plus
  const newVersion = /dynamically imported module|Importing a module script failed|Failed to fetch dynamically/i.test(message)

  return (
    <main className={styles.center} style={{ minHeight: '100dvh' }}>
      <span className={styles.icon}>
        <TriangleAlert size={32} aria-hidden="true" />
      </span>
      <h1 className={styles.title}>{newVersion ? 'Nouvelle version disponible' : 'Oups, un souci'}</h1>
      <p className={styles.text}>
        {newVersion
          ? 'L’app vient d’être mise à jour. Recharge la page pour continuer.'
          : 'Cette page a rencontré un problème. Recharge-la ; si ça recommence, préviens un dirigeant du club.'}
      </p>
      <button type="button" className={styles.button} onClick={() => window.location.reload()}>
        <RefreshCw size={18} aria-hidden="true" style={{ marginRight: 8 }} />
        Recharger
      </button>
      <a href={import.meta.env.BASE_URL} className={styles.text} style={{ marginTop: 'var(--space-3)' }}>
        Retour à l’accueil
      </a>
      {!newVersion && message && (
        <details className={styles.text} style={{ fontSize: 'var(--text-xs)' }}>
          <summary>Détail technique</summary>
          {message}
        </details>
      )}
    </main>
  )
}
