import { useEffect, useState, type FormEvent } from 'react'
import type { User } from '@supabase/supabase-js'
import { Button, Card, Field, Input, Notice } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { friendlyError } from '../../lib/errors'
import { supabase } from '../../lib/supabase'
import styles from './Account.module.css'
import { PasswordInput } from './PasswordInput'
import { PASSWORD_MIN } from './password'

/** Retour d'un lien de confirmation de nouvelle adresse (voir AuthProvider). */
export type EmailReturn = 'confirme' | 'expire' | null

/** Adresse e-mail et mot de passe facultatif. */
export function SignInCard({ user, emailReturn }: { user: User; emailReturn: EmailReturn }) {
  const [open, setOpen] = useState<'email' | 'password' | null>(null)
  const [saved, setSaved] = useState<string | null>(null)
  const pending = user.new_email ?? null
  const hasPassword = user.user_metadata.has_password === true

  // Changement confirmé depuis un autre appareil ou une autre app : on relit le compte
  useEffect(() => {
    if (!pending) return
    const refresh = () => {
      if (document.visibilityState === 'visible') void supabase?.auth.refreshSession()
    }
    refresh()
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [pending])

  function done(message: string | null) {
    setOpen(null)
    setSaved(message)
  }

  return (
    <Card title="Ma connexion">
      {emailReturn === 'expire' && <Notice tone="error">Ce lien de confirmation a expiré ou a déjà servi. Redemande le changement ci-dessous.</Notice>}
      {emailReturn === 'confirme' && !pending && <Notice tone="success">Ton adresse e-mail est confirmée.</Notice>}
      {saved && <Notice tone="success">{saved}</Notice>}

      <div className={styles.setting}>
        <div className={styles.settingText}>
          <span className={styles.settingLabel}>Adresse e-mail</span>
          <span className={styles.settingValue}>{user.email}</span>
        </div>
        {open !== 'email' && (
          <Button variant="secondary" small aria-label="Modifier l’adresse e-mail" onClick={() => setOpen('email')}>
            Modifier
          </Button>
        )}
      </div>
      {pending && open !== 'email' && (
        <Notice>
          Changement vers <strong>{pending}</strong> en attente&nbsp;: ouvre le lien reçu à cette adresse et, si tu en reçois un, celui envoyé à
          l’adresse actuelle. Pense aux indésirables.
        </Notice>
      )}
      {open === 'email' && <EmailForm current={user.email ?? ''} onDone={done} />}

      <div className={styles.setting}>
        <div className={styles.settingText}>
          <span className={styles.settingLabel}>Mot de passe</span>
          <span className={styles.settingValue}>{hasPassword ? '••••••••' : 'Aucun : tu te connectes par code'}</span>
        </div>
        {open !== 'password' && (
          <Button variant="secondary" small aria-label={hasPassword ? 'Modifier le mot de passe' : 'Choisir un mot de passe'} onClick={() => setOpen('password')}>
            {hasPassword ? 'Modifier' : 'Choisir'}
          </Button>
        )}
      </div>
      {open === 'password' && <PasswordForm email={user.email ?? ''} onDone={done} />}
    </Card>
  )
}

function EmailForm({ current, onDone }: { current: string; onDone: (message: string | null) => void }) {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!supabase) return
    const next = email.trim().toLowerCase()
    if (next === current.toLowerCase()) {
      setError('C’est déjà ton adresse actuelle.')
      return
    }
    setBusy(true)
    setError(null)
    const { error: err } = await supabase.auth.updateUser(
      { email: next },
      { emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}` },
    )
    setBusy(false)
    if (err) setError(friendlyError(err))
    else onDone(null)
  }

  return (
    <form onSubmit={(e) => void save(e)} className={styles.form}>
      <Field label="Nouvelle adresse" hint="Tu recevras un lien à ouvrir pour confirmer. L’adresse actuelle reste valable en attendant.">
        {(a) => (
          <Input
            {...a}
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            required
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        )}
      </Field>
      {error && <Notice tone="error">{error}</Notice>}
      <FormButtons busy={busy} onCancel={() => onDone(null)} />
    </form>
  )
}

function PasswordForm({ email, onDone }: { email: string; onDone: (message: string | null) => void }) {
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!supabase) return
    setBusy(true)
    setError(null)
    // has_password ne sert qu'à l'affichage de cette page
    const { error: err } = await supabase.auth.updateUser({ password, data: { has_password: true } })
    setBusy(false)
    if (err) setError(friendlyError(err))
    else onDone('Mot de passe enregistré. Tu peux toujours te connecter avec un code.')
  }

  return (
    <form onSubmit={(e) => void save(e)} className={styles.form}>
      {/* Pour que le téléphone enregistre le mot de passe avec la bonne adresse */}
      <input type="email" name="email" autoComplete="username" value={email} readOnly hidden />
      <Field label="Nouveau mot de passe" hint={`Au moins ${PASSWORD_MIN} caractères.`}>
        {(a) => <PasswordInput {...a} autoComplete="new-password" minLength={PASSWORD_MIN} autoFocus value={password} onChange={setPassword} />}
      </Field>
      {error && <Notice tone="error">{error}</Notice>}
      <FormButtons busy={busy} onCancel={() => onDone(null)} />
    </form>
  )
}

function FormButtons({ busy, onCancel }: { busy: boolean; onCancel: () => void }) {
  return (
    <div className={uiStyles.grid2}>
      <Button variant="ghost" disabled={busy} onClick={onCancel}>
        Annuler
      </Button>
      <Button type="submit" loading={busy}>
        Enregistrer
      </Button>
    </div>
  )
}
