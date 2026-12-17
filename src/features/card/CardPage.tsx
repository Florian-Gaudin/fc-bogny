import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { LogIn, UserRound, WifiOff } from 'lucide-react'
import { QrCode } from '../../components/QrCode'
import { Card, Notice, Page, PageHeader, Sheet, Spinner } from '../../components/ui'
import { buttonClass, uiStyles } from '../../components/ui/styles'
import { friendlyError } from '../../lib/errors'
import { appLink } from '../../lib/share'
import { useNow } from '../../lib/useNow'
import { useAuth } from '../auth/authContext'
import { displayName } from '../auth/roles'
import { useClubIdentity } from '../club/api'
import { useMyCard } from './api'
import { readCachedCard } from './cache'
import styles from './CardPage.module.css'
import { cardStatus, formatMemberNumber } from './logic'
import { MemberCard } from './MemberCard'

export function CardPage() {
  const club = useClubIdentity()
  const { loading, session } = useAuth()
  const userId = session?.user.id ?? null
  const now = useNow(60_000)
  const [saved] = useState(readCachedCard)
  const [zoom, setZoom] = useState(false)
  const query = useMyCard(userId)

  useEffect(() => {
    document.title = `Ma carte · ${club.shortName}`
  }, [club.shortName])

  // La copie du téléphone s'affiche tout de suite, et reste là sans réseau (même si la session n'a pas pu être renouvelée)
  const local = saved && (!userId || saved.userId === userId) ? saved : null
  const card = query.data ?? local
  const offline = !query.data && (query.isError || query.fetchStatus === 'paused' || (!loading && !session))

  if (!card) {
    if (loading || (session && query.isPending && query.fetchStatus !== 'paused')) return <Spinner />
    return (
      <Page>
        <PageHeader title="Ma carte" subtitle="Ta carte de membre, toujours dans ta poche." />
        {session ? (
          <Notice tone="error">{query.error ? friendlyError(query.error) : 'Ouvre ta carte une première fois avec du réseau : elle restera ensuite sur ce téléphone.'}</Notice>
        ) : (
          <Card>
            <p>Connecte-toi pour afficher ta carte. Ensuite, elle reste sur ton téléphone, même sans réseau.</p>
            <Link to="/connexion?retour=/carte" className={buttonClass('primary', true)}>
              <LogIn size={20} aria-hidden="true" />
              Me connecter
            </Link>
          </Card>
        )}
      </Page>
    )
  }

  const status = cardStatus(card.validSeason, now)
  const qrValue = appLink(`/verifier/${card.token}`)
  const nameMissing = !card.firstName || !card.lastName

  return (
    <Page>
      <PageHeader title="Ma carte" subtitle="À faire scanner par un dirigeant." />
      <MemberCard card={card} now={now} qrValue={qrValue} onQr={() => setZoom(true)} />

      {offline && (
        <p className={styles.offline} role="status">
          <WifiOff size={16} aria-hidden="true" /> Carte enregistrée sur ce téléphone
        </p>
      )}
      {status !== 'valide' && (
        <Notice>
          {status === 'a-valider'
            ? 'Ta carte sera valide dès qu’un dirigeant aura confirmé ton inscription pour la saison.'
            : 'Nouvelle saison : un dirigeant doit confirmer ton inscription.'}
        </Notice>
      )}
      {session && (nameMissing || !card.photo) && (
        <Link to="/compte" className={buttonClass('secondary', true)}>
          <UserRound size={20} aria-hidden="true" />
          {nameMissing ? 'Compléter mon nom' : 'Ajouter ma photo'}
        </Link>
      )}

      <Sheet open={zoom} title={displayName({ first_name: card.firstName, last_name: card.lastName })} onClose={() => setZoom(false)}>
        <div className={styles.zoom}>
          <QrCode value={qrValue} label="QR code de la carte, en grand" className={styles.zoomQr} />
          <p className={uiStyles.hint}>Carte n° {formatMemberNumber(card.memberNumber)}. Monte la luminosité si le scan est difficile.</p>
        </div>
      </Sheet>
    </Page>
  )
}
