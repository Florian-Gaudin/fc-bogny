import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { LogIn } from 'lucide-react'
import { Card, Notice, Page, PageHeader, Spinner } from '../../components/ui'
import { buttonClass } from '../../components/ui/styles'
import { useBuvetteAccess } from './access'

/** Caisse, bilan et produits : réservés à ceux qui tiennent la buvette. */
export function BuvetteGate({ children }: { children: ReactNode }) {
  const access = useBuvetteAccess()
  if (access === 'oui') return <>{children}</>
  if (access === 'attente') return <Spinner />
  return (
    <Page>
      <PageHeader title="Buvette" />
      {access === 'deconnecte' ? (
        <Card>
          <p>Connecte-toi pour tenir la caisse. Ensuite, elle marche même sans réseau.</p>
          <Link to="/connexion?retour=/buvette" className={buttonClass('primary', true)}>
            <LogIn size={20} aria-hidden="true" />
            Me connecter
          </Link>
        </Card>
      ) : (
        <Notice>La caisse est réservée aux bénévoles de la buvette. Demande l’accès à un dirigeant.</Notice>
      )}
    </Page>
  )
}
