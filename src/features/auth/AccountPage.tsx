import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { LogOut, Settings } from 'lucide-react'
import { Badge, Button, Card, Field, Input, Notice, Page, PageHeader } from '../../components/ui'
import { buttonClass, uiStyles } from '../../components/ui/styles'
import { friendlyError } from '../../lib/errors'
import { supabase } from '../../lib/supabase'
import { safeRedirect, useAuth, type Profile } from './authContext'
import { ROLE_LABELS, type AppRole } from './roles'

const ROLE_HELP: Record<AppRole, string> = {
  supporter: 'Tu suis le club : calendrier, actus, pronostics et carte supporter.',
  joueur: 'Tu peux répondre aux convocations, proposer ou réserver un covoiturage, voter et pronostiquer.',
  coach: 'Tu prépares et partages les compos des équipes qui te sont confiées.',
  dirigeant: 'Tu gères les matchs, les équipes, les convocations et tu peux inviter des joueurs, des coachs et des supporters.',
  president: 'Tu as accès à tout, y compris aux rôles des membres et aux réglages du club.',
}

export function AccountPage() {
  const { user, profile, role, isStaff, signOut } = useAuth()
  const [params] = useSearchParams()
  const welcome = params.has('bienvenue')
  const retour = safeRedirect(params.get('retour'), '/')

  return (
    <Page>
      <PageHeader title={profile?.first_name ? `Bonjour ${profile.first_name} !` : 'Mon compte'} subtitle={user?.email} />

      {welcome && (
        <Notice tone="success">
          Bienvenue dans l’app du club ! Indique ton prénom et ton nom pour que les dirigeants te reconnaissent.
        </Notice>
      )}

      {/* La clé réinitialise le formulaire quand le profil arrive ou change */}
      <ProfileForm key={profile?.updated_at ?? 'vide'} profile={profile} welcome={welcome} retour={retour} />

      {role && (
        <Card title="Mon rôle">
          <div className={uiStyles.row}>
            <Badge tone="sky">{ROLE_LABELS[role]}</Badge>
          </div>
          <p>{ROLE_HELP[role]}</p>
          {isStaff && (
            <Link to="/admin" className={buttonClass('primary', true)}>
              <Settings size={20} aria-hidden="true" />
              Administration du club
            </Link>
          )}
        </Card>
      )}

      <Button variant="secondary" block onClick={() => void signOut()}>
        <LogOut size={20} aria-hidden="true" />
        Se déconnecter
      </Button>
    </Page>
  )
}

function ProfileForm({ profile, welcome, retour }: { profile: Profile | null; welcome: boolean; retour: string }) {
  const { refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [firstName, setFirstName] = useState(profile?.first_name ?? '')
  const [lastName, setLastName] = useState(profile?.last_name ?? '')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!supabase || !profile) return
    setBusy(true)
    setMessage(null)
    const { error } = await supabase
      .from('profiles')
      .update({ first_name: firstName.trim() || null, last_name: lastName.trim() || null })
      .eq('id', profile.id)
    setBusy(false)
    if (error) {
      setMessage({ tone: 'error', text: friendlyError(error) })
      return
    }
    await refreshProfile()
    if (welcome) navigate(retour, { replace: true })
    else setMessage({ tone: 'success', text: 'C’est enregistré.' })
  }

  return (
    <Card title="Mon profil">
      <form onSubmit={save} style={{ display: 'grid', gap: 'var(--space-4)' }}>
        <div className={uiStyles.grid2}>
          <Field label="Prénom">
            {(a) => (
              <Input {...a} autoComplete="given-name" required maxLength={60} value={firstName} onChange={(e) => setFirstName(e.target.value)} />
            )}
          </Field>
          <Field label="Nom">
            {(a) => (
              <Input {...a} autoComplete="family-name" required maxLength={60} value={lastName} onChange={(e) => setLastName(e.target.value)} />
            )}
          </Field>
        </div>
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
        <Button type="submit" block loading={busy}>
          {welcome ? 'Continuer' : 'Enregistrer'}
        </Button>
      </form>
    </Card>
  )
}
