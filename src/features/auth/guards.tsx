import type { ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { ShieldAlert } from 'lucide-react'
import { Spinner } from '../../components/ui'
import { buttonClass } from '../../components/ui/styles'
import { useAuth } from './authContext'
import pageStyles from '../../pages/SimplePage.module.css'

export function RequireAuth({ children }: { children: ReactNode }) {
  const { loading, session } = useAuth()
  const location = useLocation()
  if (loading) return <Spinner />
  if (!session) {
    const retour = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/connexion?retour=${retour}`} replace />
  }
  return <>{children}</>
}

export function RequireStaff({ children }: { children: ReactNode }) {
  const { loading, isStaff } = useAuth()
  return (
    <RequireAuth>
      {loading ? (
        <Spinner />
      ) : isStaff ? (
        children
      ) : (
        <section className={pageStyles.center}>
          <span className={pageStyles.icon}>
            <ShieldAlert size={32} aria-hidden="true" />
          </span>
          <h1 className={pageStyles.title}>Réservé aux dirigeants</h1>
          <p className={pageStyles.text}>Si tu fais partie du bureau, demande au président de t’envoyer une invitation.</p>
          <Link to="/" className={buttonClass('primary')}>
            Retour à l’accueil
          </Link>
        </section>
      )}
    </RequireAuth>
  )
}
