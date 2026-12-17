import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Ban, ImageOff, Pencil, QrCode, RotateCcw, Trash2 } from 'lucide-react'
import { Badge, Button, Card, Field, Input, Notice, Page, PageHeader, Select, Spinner } from '../../components/ui'
import { buttonClass, uiStyles } from '../../components/ui/styles'
import { formatMatchDay } from '../../lib/dates'
import { friendlyError } from '../../lib/errors'
import { seasonFor } from '../../lib/season'
import { useNow } from '../../lib/useNow'
import { setTeamCoach, updateMemberRole, useTeamCoaches, useTeams } from '../admin/api'
import { useAuth } from '../auth/authContext'
import { PersonAvatar } from '../auth/Avatar'
import { RequireStaff } from '../auth/guards'
import { deleteProfilePhoto, useMemberPhotos } from '../auth/photo'
import { ROLE_LABELS, assignableRoles, displayName, type AppRole } from '../auth/roles'
import { setCardValid } from '../card/api'
import { formatMemberNumber } from '../card/logic'
import { saveMember, linkAccount, useMembers } from '../members/api'
import { memberName } from '../members/logic'
import styles from '../members/Members.module.css'
import { deleteAccount, renewCard, setAccountDisabled, setAccountName, setBuvetteAccess, useAccounts, useRefreshAccounts } from './api'
import { canAdminAccount, canUseBuvette, isCardValid, suggestMember, type Account } from './logic'

const BACK = { to: '/admin/comptes', label: 'Comptes' }

export function Component() {
  return (
    <RequireStaff>
      <AccountRoute />
    </RequireStaff>
  )
}

function AccountRoute() {
  const { id } = useParams()
  const accounts = useAccounts()
  if (accounts.isPending) return <Spinner />
  const account = accounts.data?.find((a) => a.id === id)
  if (!account) {
    return (
      <Page>
        <PageHeader title="Compte introuvable" back={BACK} />
        <Notice tone={accounts.isError ? 'error' : 'info'}>{accounts.isError ? friendlyError(accounts.error) : 'Ce compte a été supprimé.'}</Notice>
      </Page>
    )
  }
  return <AccountView account={account} />
}

type Run = (action: () => Promise<unknown>, success?: string) => Promise<boolean>

function AccountView({ account: a }: { account: Account }) {
  const { user, role, isPresident } = useAuth()
  const navigate = useNavigate()
  const refresh = useRefreshAccounts()
  const photos = useMemberPhotos()
  const now = useNow(60 * 60_000)
  const season = seasonFor(now)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)
  const [confirm, setConfirm] = useState<'suspendre' | 'supprimer' | 'qr' | null>(null)
  const mine = a.id === user?.id
  const admin = canAdminAccount({ id: user?.id ?? '', role }, a)
  const photo = photos.data?.get(a.id)
  const name = displayName(a)

  const run: Run = async (action, success) => {
    setBusy(true)
    setMessage(null)
    try {
      await action()
      await refresh()
      if (success) setMessage({ tone: 'success', text: success })
      return true
    } catch (err) {
      setMessage({ tone: 'error', text: friendlyError(err) })
      return false
    } finally {
      setBusy(false)
      setConfirm(null)
    }
  }

  return (
    <Page>
      <PageHeader title={name} subtitle={a.email} back={BACK} />
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      {a.disabled_at && <Notice tone="error">Compte suspendu : cette personne ne peut plus se connecter et n’a plus aucun accès.</Notice>}
      {mine && (
        <Notice>
          C’est ton compte : ton nom, ta photo et ta connexion se modifient dans <Link to="/compte">Mon compte</Link>.
        </Notice>
      )}

      <Card title="Compte">
        <div className={styles.identity}>
          <PersonAvatar photo={photo} person={a} size={72} />
          <dl className={styles.facts}>
            <div>
              <dt>Créé le</dt>
              <dd>{formatMatchDay(new Date(a.created_at))}</dd>
            </div>
            <div>
              <dt>Dernière connexion</dt>
              <dd>{a.last_sign_in_at ? formatMatchDay(new Date(a.last_sign_in_at)) : 'Jamais'}</dd>
            </div>
          </dl>
        </div>
        {admin && <NameEditor account={a} run={run} busy={busy} />}
        {photo && !mine && (
          <Button variant="ghost" block disabled={busy} onClick={() => void run(() => deleteProfilePhoto(a.id), 'Photo retirée.')}>
            <ImageOff size={18} aria-hidden="true" />
            Retirer la photo
          </Button>
        )}
      </Card>

      <RoleCard account={a} run={run} busy={busy} />

      <Card title="Accès et carte">
        <label className={styles.switch}>
          <span>
            <strong>Inscrit pour {season}</strong>
            <small>Carte n° {a.member_number === null ? '–' : formatMemberNumber(a.member_number)}, valide si la case est cochée.</small>
          </span>
          <input type="checkbox" disabled={busy} checked={isCardValid(a, now)} onChange={(e) => void run(() => setCardValid({ profileId: a.id }, e.target.checked))} />
        </label>
        <label className={styles.switch}>
          <span>
            <strong>Buvette</strong>
            <small>{a.role === 'dirigeant' || a.role === 'president' ? 'Toujours ouverte aux dirigeants.' : 'Peut tenir la caisse et voir le bilan.'}</small>
          </span>
          <input
            type="checkbox"
            disabled={busy || !admin || a.role === 'dirigeant' || a.role === 'president'}
            checked={canUseBuvette(a)}
            onChange={(e) => void run(() => setBuvetteAccess(a.id, e.target.checked))}
          />
        </label>
        {(admin || mine) &&
          (confirm === 'qr' ? (
            <Confirm question="L’ancien QR code ne marchera plus. Continuer ?" yes="Oui, changer" busy={busy} onYes={() => void run(() => renewCard(a.id), 'Nouveau QR code créé : il s’affiche sur la carte à la prochaine ouverture.')} onNo={() => setConfirm(null)} />
          ) : (
            <Button variant="ghost" block onClick={() => setConfirm('qr')}>
              <QrCode size={18} aria-hidden="true" />
              Changer le QR code de la carte
            </Button>
          ))}
      </Card>

      <MemberCardLink account={a} run={run} busy={busy} />

      {admin && (
        <Card title="Suspendre ou supprimer">
          {a.disabled_at ? (
            <Button variant="secondary" block loading={busy} onClick={() => void run(() => setAccountDisabled(a.id, false), 'Compte réactivé.')}>
              <RotateCcw size={18} aria-hidden="true" />
              Réactiver le compte
            </Button>
          ) : confirm === 'suspendre' ? (
            <Confirm question={`Suspendre ${name} ? Ses accès sont coupés tout de suite. Tu pourras le réactiver.`} yes="Oui, suspendre" busy={busy} onYes={() => void run(() => setAccountDisabled(a.id, true))} onNo={() => setConfirm(null)} />
          ) : (
            <Button variant="secondary" block onClick={() => setConfirm('suspendre')}>
              <Ban size={18} aria-hidden="true" />
              Suspendre le compte
            </Button>
          )}
          {isPresident &&
            (confirm === 'supprimer' ? (
              <Confirm
                question={`Supprimer définitivement le compte de ${name}, sa carte et sa photo ? Sa fiche dans les effectifs est gardée.`}
                yes="Oui, supprimer"
                busy={busy}
                onYes={() => void run(() => deleteAccount(a.id)).then((ok) => (ok ? navigate('/admin/comptes', { replace: true }) : undefined))}
                onNo={() => setConfirm(null)}
              />
            ) : (
              <Button variant="ghost" block onClick={() => setConfirm('supprimer')}>
                <Trash2 size={18} aria-hidden="true" />
                Supprimer le compte
              </Button>
            ))}
        </Card>
      )}
      {!admin && !mine && <p className={uiStyles.hint}>Seul le président peut suspendre ou modifier le compte d’un dirigeant.</p>}
    </Page>
  )
}

function Confirm({ question, yes, busy, onYes, onNo }: { question: string; yes: string; busy: boolean; onYes: () => void; onNo: () => void }) {
  return (
    <Notice tone="error">
      {question}
      <span className={styles.confirm}>
        <Button small variant="danger" loading={busy} onClick={onYes}>
          {yes}
        </Button>
        <Button small variant="ghost" disabled={busy} onClick={onNo}>
          Annuler
        </Button>
      </span>
    </Notice>
  )
}

function NameEditor({ account: a, run, busy }: { account: Account; run: Run; busy: boolean }) {
  const [editing, setEditing] = useState(false)
  const [first, setFirst] = useState(a.first_name ?? '')
  const [last, setLast] = useState(a.last_name ?? '')

  if (!editing) {
    return (
      <Button variant="secondary" block onClick={() => setEditing(true)}>
        <Pencil size={18} aria-hidden="true" />
        Corriger le nom
      </Button>
    )
  }
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (await run(() => setAccountName(a.id, first, last), 'Nom corrigé.')) setEditing(false)
  }
  return (
    <form className={styles.form} onSubmit={(e) => void submit(e)}>
      <div className={uiStyles.grid2}>
        <Field label="Prénom">{(f) => <Input {...f} required maxLength={60} autoComplete="off" value={first} onChange={(e) => setFirst(e.target.value)} />}</Field>
        <Field label="Nom">{(f) => <Input {...f} required maxLength={60} autoComplete="off" value={last} onChange={(e) => setLast(e.target.value)} />}</Field>
      </div>
      <div className={uiStyles.grid2}>
        <Button variant="ghost" disabled={busy} onClick={() => setEditing(false)}>
          Annuler
        </Button>
        <Button type="submit" loading={busy}>
          Enregistrer
        </Button>
      </div>
    </form>
  )
}

function RoleCard({ account: a, run, busy }: { account: Account; run: Run; busy: boolean }) {
  const { role, isPresident, user } = useAuth()
  const teams = useTeams()
  const coaches = useTeamCoaches()
  const options = a.id === user?.id && !isPresident ? [] : assignableRoles(role, a.role)
  const assigned = new Set((coaches.data ?? []).filter((c) => c.profile_id === a.id).map((c) => c.team_id))

  return (
    <Card title="Rôle">
      {options.length > 0 ? (
        <Select
          aria-label="Rôle"
          value={a.role}
          disabled={busy}
          onChange={(e) => {
            const next = e.target.value as AppRole
            if (window.confirm(`Donner le rôle « ${ROLE_LABELS[next]} » à ${displayName(a)} ?`)) void run(() => updateMemberRole(a.id, next), `${displayName(a)} est maintenant ${ROLE_LABELS[next].toLowerCase()}.`)
          }}
        >
          {options.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </Select>
      ) : (
        <div className={uiStyles.row}>
          <Badge tone="sky">{ROLE_LABELS[a.role]}</Badge>
        </div>
      )}
      {a.role === 'coach' && (
        <fieldset className={styles.chips}>
          <legend className={uiStyles.label}>Équipes confiées</legend>
          {(teams.data ?? []).map((t) => (
            <label key={t.id} className={styles.chip}>
              <input type="checkbox" disabled={busy} checked={assigned.has(t.id)} onChange={(e) => void run(() => setTeamCoach(t.id, a.id, e.target.checked))} />
              {t.name}
            </label>
          ))}
        </fieldset>
      )}
    </Card>
  )
}

/** Relie le compte à sa fiche d'effectif : indispensable pour les futures convocations. */
function MemberCardLink({ account: a, run, busy }: { account: Account; run: Run; busy: boolean }) {
  const members = useMembers()
  const [choice, setChoice] = useState('')
  const linked = members.data?.find((m) => m.id === a.member_id)
  const suggestion = suggestMember(a, members.data ?? [])
  const free = (members.data ?? []).filter((m) => !m.profileId && m.active).sort((x, y) => x.lastName.localeCompare(y.lastName, 'fr'))
  const target = choice || suggestion?.id || ''

  return (
    <Card title="Fiche effectif">
      {linked ? (
        <>
          <Link to={`/effectifs/${linked.id}`} className={buttonClass('secondary', true)}>
            Voir la fiche de {memberName(linked)}
          </Link>
          <Button variant="ghost" block disabled={busy} onClick={() => void run(() => linkAccount(linked.id, null), 'Compte et fiche séparés.')}>
            Ce n’est pas la bonne personne
          </Button>
        </>
      ) : (
        <>
          <p className={uiStyles.hint}>{suggestion ? `La fiche de ${memberName(suggestion)} semble correspondre.` : 'Ce compte n’est relié à aucune fiche.'}</p>
          {free.length > 0 && (
            <>
              <Select aria-label="Fiche à relier" value={target} onChange={(e) => setChoice(e.target.value)}>
                <option value="">Choisir une fiche…</option>
                {free.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.lastName} {m.firstName} {m.teams.length > 0 && `(${m.teams.map((t) => t.name).join(', ')})`}
                  </option>
                ))}
              </Select>
              <Button variant="secondary" block disabled={!target} loading={busy} onClick={() => void run(() => linkAccount(target, a.id), 'Compte relié à la fiche.')}>
                Relier cette fiche
              </Button>
            </>
          )}
          {a.last_name && !suggestion && (
            <Button
              variant="ghost"
              block
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  const id = await saveMember(null, {
                    first_name: a.first_name ?? '',
                    last_name: a.last_name ?? '',
                    email: a.email,
                    kind: a.role === 'coach' ? 'educateur' : a.role === 'joueur' ? 'joueur' : a.role === 'supporter' ? 'benevole' : 'dirigeant',
                  })
                  await linkAccount(id, a.id)
                }, 'Fiche créée et reliée.')
              }
            >
              Créer sa fiche
            </Button>
          )}
        </>
      )}
    </Card>
  )
}
