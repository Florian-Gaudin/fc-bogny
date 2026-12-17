import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Camera, LogOut, Settings, Trash2 } from 'lucide-react'
import { Badge, Button, Card, Field, Input, Notice, Page, PageHeader } from '../../components/ui'
import { buttonClass, uiStyles } from '../../components/ui/styles'
import { friendlyError } from '../../lib/errors'
import { supabase } from '../../lib/supabase'
import { Avatar } from './Avatar'
import { safeRedirect, useAuth, type Profile } from './authContext'
import { deleteProfilePhoto, photoKey, preparePhoto, saveProfilePhoto, useProfilePhoto } from './photo'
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

      {user && !welcome && <PhotoCard userId={user.id} />}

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

function PhotoCard({ userId }: { userId: string }) {
  const queryClient = useQueryClient()
  const { data: photo } = useProfilePhoto(userId)
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function change(next: () => Promise<string | null>) {
    setBusy(true)
    setError(null)
    try {
      queryClient.setQueryData(photoKey(userId), await next())
    } catch {
      setError('La photo n’a pas pu être enregistrée. Essaie une autre image, ou vérifie le réseau.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card title="Ma photo">
      <div className={uiStyles.row}>
        <Avatar size={88} />
        <div style={{ display: 'grid', gap: 'var(--space-2)', flex: 1 }}>
          <Button variant="secondary" loading={busy} onClick={() => input.current?.click()}>
            <Camera size={20} aria-hidden="true" />
            {photo ? 'Changer' : 'Ajouter'}
          </Button>
          {photo && (
            <Button
              variant="ghost"
              small
              disabled={busy}
              onClick={() => void change(() => deleteProfilePhoto(userId).then(() => null))}
            >
              <Trash2 size={18} aria-hidden="true" />
              Retirer
            </Button>
          )}
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        aria-label="Choisir une photo"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file)
            void change(async () => {
              const image = await preparePhoto(file)
              await saveProfilePhoto(userId, image)
              return image
            })
        }}
      />
      <p className={uiStyles.hint}>Visible par toi et les dirigeants du club.</p>
      {error && <Notice tone="error">{error}</Notice>}
    </Card>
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
