import { useSearchParams } from 'react-router'
import { LogOut } from 'lucide-react'
import { Button, Notice, Page, PageHeader } from '../../components/ui'
import { safeRedirect, useAuth } from './authContext'
import { PhotoCard } from './PhotoCard'
import { ProfileCard } from './ProfileCard'
import { SignInCard, type EmailReturn } from './SignInCard'

export function AccountPage() {
  const { user, profile, signOut } = useAuth()
  const [params] = useSearchParams()
  const welcome = params.has('bienvenue')
  const retour = safeRedirect(params.get('retour'), '/')

  return (
    <Page>
      <PageHeader title={profile?.first_name ? `Bonjour ${profile.first_name} !` : 'Mon compte'} />

      {welcome && (
        <Notice tone="success">
          Bienvenue dans l’app du club ! Indique ton prénom et ton nom pour que les dirigeants te reconnaissent.
        </Notice>
      )}

      {/* La clé réinitialise le bloc quand le profil arrive */}
      <ProfileCard key={profile?.id ?? 'vide'} profile={profile} welcome={welcome} retour={retour} />

      {user && !welcome && (
        <>
          <PhotoCard userId={user.id} />
          <SignInCard user={user} emailReturn={params.get('email') as EmailReturn} />
        </>
      )}

      <Button variant="secondary" block onClick={() => void signOut()}>
        <LogOut size={20} aria-hidden="true" />
        Se déconnecter
      </Button>
    </Page>
  )
}
