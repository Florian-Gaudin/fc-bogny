import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Archive, ArchiveRestore, Mail, MessageCircle, Pencil, Phone, Trash2 } from 'lucide-react'
import { Badge, Button, Card, Notice, Page, PageHeader, Spinner } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { formatShortDay } from '../../lib/dates'
import { friendlyError } from '../../lib/errors'
import { useNow } from '../../lib/useNow'
import { AccountLink } from '../accounts/AccountLink'
import { useAuth } from '../auth/authContext'
import { useManagedTeams } from '../tactics/clubApi'
import { deleteMember, saveMember, useMembers, useRefreshMembers } from './api'
import { RequireTeamManager } from './guard'
import { GAP_LABELS, KIND_LABELS, POSITION_LABELS, ageStatus, category, gaps, internationalPhone, memberName, type Member } from './logic'
import { MemberForm } from './MemberForm'
import styles from './Members.module.css'

const BACK = { to: '/effectifs', label: 'Effectifs' }

export function Component() {
  return (
    <RequireTeamManager>
      <MemberRoute />
    </RequireTeamManager>
  )
}

function MemberRoute() {
  const { id = '' } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const members = useMembers()
  const teams = useManagedTeams()
  const [editing, setEditing] = useState(false)

  if (members.isPending || teams.isPending) return <Spinner />
  if (members.isError || teams.isError) {
    return (
      <Page>
        <PageHeader title="Fiche" back={BACK} />
        <Notice tone="error">{friendlyError(members.error ?? teams.error)}</Notice>
      </Page>
    )
  }

  if (id === 'nouveau') {
    return (
      <Page>
        <PageHeader title="Nouvelle fiche" back={BACK} />
        <MemberForm
          member={null}
          teams={teams.data}
          defaultTeam={Number(params.get('equipe')) || undefined}
          onDone={(newId) => void navigate(`/effectifs/${newId}`, { replace: true })}
          onCancel={() => void navigate(-1)}
        />
      </Page>
    )
  }

  const member = members.data.find((m) => m.id === id)
  if (!member) {
    return (
      <Page>
        <PageHeader title="Fiche introuvable" back={BACK} />
        <Notice>Cette fiche n’existe plus, ou la personne n’est pas dans tes équipes.</Notice>
      </Page>
    )
  }
  if (editing) {
    return (
      <Page>
        <PageHeader title={memberName(member)} subtitle="Modifier la fiche" back={BACK} />
        <MemberForm member={member} teams={teams.data} onDone={() => setEditing(false)} onCancel={() => setEditing(false)} />
      </Page>
    )
  }
  return <MemberView member={member} onEdit={() => setEditing(true)} />
}

function MemberView({ member: m, onEdit }: { member: Member; onEdit: () => void }) {
  const { isStaff } = useAuth()
  const navigate = useNavigate()
  const refresh = useRefreshMembers()
  const now = useNow(60 * 60_000)
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const missing = gaps(m, now)
  const age = ageStatus(m.birthYear, now)

  async function run(action: () => Promise<unknown>, then?: () => void) {
    setBusy(true)
    setError(null)
    try {
      await action()
      await refresh()
      then?.()
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Page>
      <PageHeader title={memberName(m)} subtitle={[KIND_LABELS[m.kind], m.teams.map((t) => t.name).join(', ')].filter(Boolean).join(' · ')} back={BACK} />

      {!m.active && <Notice>Fiche archivée : la personne n’apparaît plus dans les effectifs ni dans les compos.</Notice>}
      {m.active && missing.length > 0 && <Notice>À compléter : {missing.map((g) => GAP_LABELS[g].toLowerCase()).join(', ')}.</Notice>}

      <Card title="Fiche">
        <dl className={styles.facts}>
          <Fact label="Catégorie">
            {category(m.birthYear, now) ?? '–'} {age === 'mineur' && <Badge>Mineur</Badge>}
            {age === '18-cette-annee' && <Badge>18 ans cette année</Badge>}
          </Fact>
          <Fact label="Année de naissance">{m.birthYear ?? '–'}</Fact>
          {m.kind === 'joueur' && (
            <>
              <Fact label="Numéro">{m.shirtNumber ?? '–'}</Fact>
              <Fact label="Poste">{m.fieldPosition ? POSITION_LABELS[m.fieldPosition] : '–'}</Fact>
            </>
          )}
          <Fact label="Droit à l’image">
            {m.photoConsent === null ? 'À demander' : m.photoConsent ? 'Accord' : <strong className={styles.refusal}>Refus</strong>}
            {m.photoConsentOn && <small> le {formatShortDay(new Date(`${m.photoConsentOn}T12:00:00Z`))}</small>}
          </Fact>
        </dl>
        <Button variant="secondary" block onClick={onEdit}>
          <Pencil size={18} aria-hidden="true" />
          Modifier
        </Button>
      </Card>

      <Card title="Contacts">
        {!m.phone && !m.email && m.guardians.length === 0 && <p className={uiStyles.hint}>Aucun contact enregistré.</p>}
        {(m.phone || m.email) && <Contact name={memberName(m)} phone={m.phone} email={m.email} />}
        {m.guardians.map((g, i) => (
          <Contact key={i} name={g.name} role="Parent" phone={g.phone} email={g.email} />
        ))}
      </Card>

      {isStaff && <AccountLink member={m} />}

      {error && <Notice tone="error">{error}</Notice>}
      {isStaff ? (
        <Card title="Départ du club">
          <Button variant="secondary" block disabled={busy} onClick={() => void run(() => saveMember(m.id, { active: !m.active }))}>
            {m.active ? <Archive size={18} aria-hidden="true" /> : <ArchiveRestore size={18} aria-hidden="true" />}
            {m.active ? 'Archiver la fiche' : 'Remettre dans les effectifs'}
          </Button>
          {confirm ? (
            <Notice tone="error">
              Supprimer définitivement la fiche et les contacts de {memberName(m)} ?
              <span className={styles.confirm}>
                <Button small variant="danger" loading={busy} onClick={() => void run(() => deleteMember(m.id), () => void navigate('/effectifs', { replace: true }))}>
                  Oui, supprimer
                </Button>
                <Button small variant="ghost" onClick={() => setConfirm(false)}>
                  Annuler
                </Button>
              </span>
            </Notice>
          ) : (
            <Button variant="ghost" block onClick={() => setConfirm(true)}>
              <Trash2 size={18} aria-hidden="true" />
              Supprimer la fiche
            </Button>
          )}
          <p className={uiStyles.hint}>Archiver garde la fiche si la personne revient. Supprimer efface tout, par exemple si elle le demande.</p>
        </Card>
      ) : (
        <p className={uiStyles.hint}>
          Pour retirer ce joueur de ton équipe, décoche-la dans « Modifier ». <Link to="/effectifs">Retour aux effectifs</Link>
        </p>
      )}
    </Page>
  )
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function Contact({ name, role, phone, email }: { name: string; role?: string; phone: string | null; email: string | null }) {
  const intl = phone ? internationalPhone(phone) : null
  return (
    <div className={styles.contact}>
      <p>
        <strong>{name}</strong> {role && <span className={uiStyles.hint}>· {role}</span>}
        {phone && <span className={styles.contactLine}>{phone}</span>}
        {email && <span className={styles.contactLine}>{email}</span>}
      </p>
      <div className={styles.contactActions}>
        {intl && (
          <>
            <a href={`tel:${intl}`} className={styles.call} aria-label={`Appeler ${name}`}>
              <Phone size={18} aria-hidden="true" />
            </a>
            <a href={`https://wa.me/${intl.slice(1)}`} target="_blank" rel="noreferrer" className={styles.call} aria-label={`Écrire à ${name} sur WhatsApp`}>
              <MessageCircle size={18} aria-hidden="true" />
            </a>
          </>
        )}
        {email && (
          <a href={`mailto:${email}`} className={styles.call} aria-label={`Écrire un e-mail à ${name}`}>
            <Mail size={18} aria-hidden="true" />
          </a>
        )}
      </div>
    </div>
  )
}
