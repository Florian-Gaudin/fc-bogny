import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Navigate, useSearchParams } from 'react-router'
import { Mail } from 'lucide-react'
import { Button, Card, Field, Input, Notice, Page, PageHeader, Spinner } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { friendlyError, retryAfterSeconds } from '../../lib/errors'
import { supabase } from '../../lib/supabase'
import { useNow } from '../../lib/useNow'
import { rememberRedirect, safeRedirect, useAuth } from './authContext'
import styles from './LoginPage.module.css'
import { PasswordInput } from './PasswordInput'
import { clearPendingCode, readPendingCode, secondsLeft, writePendingCode } from './pendingCode'

const RESEND_DELAY_S = 60
const LAST_EMAIL_KEY = 'fcb:dernier-email'

function readLastEmail(): string {
  try {
    return localStorage.getItem(LAST_EMAIL_KEY) ?? ''
  } catch {
    return ''
  }
}

export function LoginPage() {
  const { available, loading, session, profile, linkError } = useAuth()
  const [params] = useSearchParams()
  const retour = safeRedirect(params.get('retour'), '/')

  // Un code vient d'être demandé : on revient directement à sa saisie, même après un rechargement
  const [pending, setPending] = useState(() => readPendingCode(params.get('email')))
  const [step, setStep] = useState<'email' | 'code' | 'password'>(pending ? 'code' : 'email')
  // « ?email=… » : adresse préremplie par un QR code personnel
  const [email, setEmail] = useState(() => pending?.email ?? (params.get('email')?.trim() || readLastEmail()))
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [alreadySent, setAlreadySent] = useState(false)
  const now = useNow(1000)
  const cooldown = pending ? secondsLeft(pending.resendAt, now) : 0
  const codeRef = useRef<HTMLInputElement>(null)
  const justVerified = useRef(false)

  useEffect(() => {
    if (step === 'code') codeRef.current?.focus()
  }, [step])

  if (!available) {
    return (
      <Page>
        <PageHeader title="Connexion" back={{ to: '/', label: 'Accueil' }} />
        <Notice>La connexion n’est pas disponible dans cette version de l’app.</Notice>
      </Page>
    )
  }
  if (loading) return <Spinner />
  // Déjà connecté (ou connexion qui vient d'aboutir) : direction la suite
  if (session) {
    const needsName = !profile?.first_name
    const target = needsName ? `/compte?bienvenue=1&retour=${encodeURIComponent(retour)}` : retour
    return <Navigate to={target} replace />
  }

  async function sendCode(e?: FormEvent) {
    e?.preventDefault()
    if (!supabase || busy) return
    const address = email.trim().toLowerCase()
    setBusy(true)
    setError(null)
    rememberRedirect(retour)
    const { error: err } = await supabase.auth.signInWithOtp({
      email: address,
      options: { emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}`, shouldCreateUser: true },
    })
    setBusy(false)
    // Trop tôt pour un nouvel envoi : le code précédent est déjà parti, on laisse le saisir
    const wait = err ? retryAfterSeconds(err) : null
    if (err && wait === null) {
      setError(friendlyError(err))
      return
    }
    try {
      localStorage.setItem(LAST_EMAIL_KEY, address)
    } catch {
      // sans importance
    }
    setEmail(address)
    setCode('')
    setStep('code')
    setAlreadySent(wait !== null)
    setPending(writePendingCode(address, wait ?? RESEND_DELAY_S))
  }

  async function signIn(e: FormEvent) {
    e.preventDefault()
    if (!supabase || busy) return
    const address = email.trim().toLowerCase()
    setBusy(true)
    setError(null)
    const { error: err } = await supabase.auth.signInWithPassword({ email: address, password })
    setBusy(false)
    if (err) {
      setError(friendlyError(err))
      return
    }
    try {
      localStorage.setItem(LAST_EMAIL_KEY, address)
    } catch {
      // sans importance
    }
  }

  function goTo(next: 'email' | 'password') {
    setStep(next)
    setError(null)
    setPassword('')
  }

  async function verify(token: string) {
    if (!supabase || busy || justVerified.current) return
    setBusy(true)
    setError(null)
    const { error: err } = await supabase.auth.verifyOtp({ email, token, type: 'email' })
    setBusy(false)
    if (err) {
      setError(friendlyError(err))
      setCode('')
      codeRef.current?.focus()
      return
    }
    // La redirection se fait au rendu suivant, une fois la session et le profil chargés
    justVerified.current = true
    clearPendingCode()
  }

  function onCodeChange(value: string) {
    const digits = value.replace(/\D/g, '').slice(0, 6)
    setCode(digits)
    if (digits.length === 6) void verify(digits)
  }

  return (
    <Page>
      <PageHeader
        title="Connexion"
        subtitle={step === 'password' ? 'Avec ton adresse et ton mot de passe.' : 'Pas besoin de mot de passe : on t’envoie un code.'}
        back={{ to: '/', label: 'Accueil' }}
      />

      {linkError && step === 'email' && <Notice tone="error">{linkError}</Notice>}

      {step === 'email' ? (
        <Card>
          <form className={styles.form} onSubmit={sendCode}>
            <Field label="Ton adresse e-mail">
              {(a) => (
                <Input
                  {...a}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  placeholder="prenom.nom@exemple.fr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              )}
            </Field>
            {error && <Notice tone="error">{error}</Notice>}
            <Button type="submit" block loading={busy}>
              <Mail size={20} aria-hidden="true" />
              Recevoir mon code
            </Button>
            <button type="button" className={`${uiStyles.linkButton} ${styles.switch}`} onClick={() => goTo('password')}>
              Se connecter avec un mot de passe
            </button>
          </form>
        </Card>
      ) : step === 'password' ? (
        <Card>
          <form className={styles.form} onSubmit={(e) => void signIn(e)}>
            <Field label="Ton adresse e-mail">
              {(a) => (
                <Input
                  {...a}
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              )}
            </Field>
            <Field label="Mot de passe" hint="Oublié ? Connecte-toi avec un code, puis change-le dans « Mon compte ».">
              {(a) => <PasswordInput {...a} autoComplete="current-password" value={password} onChange={setPassword} />}
            </Field>
            {error && <Notice tone="error">{error}</Notice>}
            <Button type="submit" block loading={busy}>
              Me connecter
            </Button>
            <button type="button" className={`${uiStyles.linkButton} ${styles.switch}`} onClick={() => goTo('email')}>
              Recevoir un code par e-mail
            </button>
          </form>
        </Card>
      ) : (
        <Card>
          <form
            className={styles.form}
            onSubmit={(e) => {
              e.preventDefault()
              void verify(code)
            }}
          >
            <p>
              {alreadySent ? 'Un code à 6 chiffres t’a déjà été envoyé à ' : 'Un code à 6 chiffres vient d’être envoyé à '}
              <strong>{email}</strong>. {alreadySent && 'Tape le dernier reçu.'}
            </p>
            <Field label="Code reçu par e-mail" hint="Pense à regarder dans les courriers indésirables.">
              {(a) => (
                <Input
                  {...a}
                  ref={codeRef}
                  className={styles.code}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="\d{6}"
                  maxLength={6}
                  placeholder="••••••"
                  value={code}
                  onChange={(e) => onCodeChange(e.target.value)}
                />
              )}
            </Field>
            {error && <Notice tone="error">{error}</Notice>}
            <Button type="submit" block loading={busy} disabled={code.length !== 6}>
              Valider
            </Button>
            <p className={styles.alt}>Tu peux aussi simplement appuyer sur le lien contenu dans l’e-mail.</p>
            <div className={styles.secondary}>
              <Button variant="ghost" small disabled={cooldown > 0 || busy} onClick={() => void sendCode()}>
                {cooldown > 0 ? `Renvoyer le code (${cooldown} s)` : 'Renvoyer le code'}
              </Button>
              <Button
                variant="ghost"
                small
                onClick={() => {
                  setStep('email')
                  setError(null)
                  setPending(null)
                  clearPendingCode()
                }}
              >
                Changer d’adresse
              </Button>
            </div>
          </form>
        </Card>
      )}
    </Page>
  )
}
