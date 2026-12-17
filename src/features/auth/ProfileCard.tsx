import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Pencil, Settings } from 'lucide-react'
import { Badge, Button, Card, Field, Input, Notice } from '../../components/ui'
import { buttonClass, uiStyles } from '../../components/ui/styles'
import { friendlyError } from '../../lib/errors'
import { supabase } from '../../lib/supabase'
import styles from './Account.module.css'
import { useAuth, type Profile } from './authContext'
import { ROLE_LABELS, type AppRole } from './roles'

const ROLE_HELP: Record<AppRole, string> = {
  supporter: 'Tu suis le club : calendrier, actus, pronostics et carte supporter.',
  joueur: 'Tu peux répondre aux convocations, proposer ou réserver un covoiturage, voter et pronostiquer.',
  coach: 'Tu prépares et partages les compos des équipes qui te sont confiées.',
  dirigeant: 'Tu gères les matchs, les équipes, les convocations et tu peux inviter des joueurs, des coachs et des supporters.',
  president: 'Tu as accès à tout, y compris aux rôles des membres et aux réglages du club.',
}

/** Nom, prénom et rôle. Les champs n'apparaissent qu'après « Modifier » (ou à la première connexion). */
export function ProfileCard({ profile, welcome, retour }: { profile: Profile | null; welcome: boolean; retour: string }) {
  const { role, isStaff } = useAuth()
  const [editing, setEditing] = useState(welcome)

  return (
    <Card title="Mon profil">
      {editing ? (
        <ProfileForm profile={profile} welcome={welcome} retour={retour} onDone={() => setEditing(false)} />
      ) : (
        <>
          <dl className={styles.facts}>
            <div>
              <dt>Prénom</dt>
              <dd>{profile?.first_name ?? '–'}</dd>
            </div>
            <div>
              <dt>Nom</dt>
              <dd>{profile?.last_name ?? '–'}</dd>
            </div>
          </dl>
          <Button variant="secondary" block disabled={!profile} onClick={() => setEditing(true)}>
            <Pencil size={18} aria-hidden="true" />
            Modifier
          </Button>
        </>
      )}

      {role && !welcome && (
        <section className={styles.role} aria-labelledby="role-title">
          <div className={uiStyles.row}>
            <h3 id="role-title" className={styles.subtitle}>
              Mon rôle
            </h3>
            <Badge tone="sky">{ROLE_LABELS[role]}</Badge>
          </div>
          <p>{ROLE_HELP[role]}</p>
          {isStaff && (
            <Link to="/admin" className={buttonClass('primary', true)}>
              <Settings size={20} aria-hidden="true" />
              Administration du club
            </Link>
          )}
        </section>
      )}
    </Card>
  )
}

function ProfileForm({ profile, welcome, retour, onDone }: { profile: Profile | null; welcome: boolean; retour: string; onDone: () => void }) {
  const { refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [firstName, setFirstName] = useState(profile?.first_name ?? '')
  const [lastName, setLastName] = useState(profile?.last_name ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!supabase || !profile) return
    setBusy(true)
    setError(null)
    const { error: err } = await supabase
      .from('profiles')
      .update({ first_name: firstName.trim() || null, last_name: lastName.trim() || null })
      .eq('id', profile.id)
    if (err) {
      setBusy(false)
      setError(friendlyError(err))
      return
    }
    await refreshProfile()
    setBusy(false)
    if (welcome) void navigate(retour, { replace: true })
    else onDone()
  }

  return (
    <form onSubmit={(e) => void save(e)} className={styles.form}>
      <div className={uiStyles.grid2}>
        <Field label="Prénom">
          {(a) => <Input {...a} autoComplete="given-name" required maxLength={60} value={firstName} onChange={(e) => setFirstName(e.target.value)} />}
        </Field>
        <Field label="Nom">
          {(a) => <Input {...a} autoComplete="family-name" required maxLength={60} value={lastName} onChange={(e) => setLastName(e.target.value)} />}
        </Field>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      <Button type="submit" block loading={busy}>
        {welcome ? 'Continuer' : 'Enregistrer'}
      </Button>
      {!welcome && (
        <Button variant="ghost" block disabled={busy} onClick={onDone}>
          Annuler
        </Button>
      )}
    </form>
  )
}
