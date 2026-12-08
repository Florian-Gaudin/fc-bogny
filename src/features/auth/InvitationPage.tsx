import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { PartyPopper } from 'lucide-react'
import { Button, Card, Notice, Page, PageHeader, Spinner } from '../../components/ui'
import { buttonClass } from '../../components/ui/styles'
import { friendlyError } from '../../lib/errors'
import { supabase } from '../../lib/supabase'
import { useAuth } from './authContext'
import { ROLE_LABELS, type AppRole } from './roles'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function InvitationPage() {
  const { token = '' } = useParams()
  const { loading, session, profile, refreshProfile } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [acceptedRole, setAcceptedRole] = useState<AppRole | null>(null)

  const preview = useQuery({
    queryKey: ['invitation', token],
    enabled: Boolean(supabase) && UUID.test(token),
    queryFn: async () => {
      const { data, error: err } = await supabase!.rpc('invitation_preview', { p_token: token })
      if (err) throw err
      return data[0] ?? null
    },
  })

  async function accept() {
    if (!supabase) return
    setBusy(true)
    setError(null)
    const { data, error: err } = await supabase.rpc('accept_invitation', { p_token: token })
    setBusy(false)
    if (err) {
      setError(friendlyError(err))
      return
    }
    await refreshProfile()
    setAcceptedRole(data)
  }

  const header = <PageHeader title="Invitation" back={{ to: '/', label: 'Accueil' }} />

  if (!UUID.test(token)) {
    return (
      <Page>
        {header}
        <Notice tone="error">Ce lien d’invitation est incomplet. Demande à la personne qui te l’a envoyé de le renvoyer.</Notice>
      </Page>
    )
  }
  if (loading || preview.isPending) return <Spinner />
  if (preview.isError) {
    return (
      <Page>
        {header}
        <Notice tone="error">{friendlyError(preview.error)}</Notice>
      </Page>
    )
  }

  const invitation = preview.data
  if (acceptedRole) {
    return (
      <Page>
        {header}
        <Card>
          <PartyPopper size={40} aria-hidden="true" />
          <p>
            C’est fait, tu es maintenant <strong>{ROLE_LABELS[acceptedRole].toLowerCase()}</strong> dans l’app du club.
          </p>
          <Link to={profile?.first_name ? '/' : '/compte?bienvenue=1'} className={buttonClass('primary', true)}>
            {profile?.first_name ? 'Aller à l’accueil' : 'Compléter mon profil'}
          </Link>
        </Card>
      </Page>
    )
  }

  if (!invitation || !invitation.is_valid) {
    return (
      <Page>
        {header}
        <Notice tone="error">
          Cette invitation a expiré ou a déjà été utilisée. Demande un nouveau lien à un dirigeant du club.
        </Notice>
      </Page>
    )
  }

  return (
    <Page>
      {header}
      <Card>
        <p>
          Tu es invité(e) à rejoindre l’app du club en tant que <strong>{ROLE_LABELS[invitation.role].toLowerCase()}</strong>.
        </p>
        {error && <Notice tone="error">{error}</Notice>}
        {session ? (
          <Button block loading={busy} onClick={() => void accept()}>
            Accepter l’invitation
          </Button>
        ) : (
          <>
            <p>Connecte-toi d’abord avec ton adresse e-mail : tu recevras un code, sans mot de passe à retenir.</p>
            <Link to={`/connexion?retour=${encodeURIComponent(`/invitation/${token}`)}`} className={buttonClass('primary', true)}>
              Me connecter pour accepter
            </Link>
          </>
        )}
      </Card>
    </Page>
  )
}
