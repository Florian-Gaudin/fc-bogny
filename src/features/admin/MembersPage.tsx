import { useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Copy, Link2, Share2, XCircle } from 'lucide-react'
import { Badge, Button, Card, Field, Input, Notice, Page, PageHeader, Segmented, Select, Spinner } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { formatShortDay } from '../../lib/dates'
import { friendlyError } from '../../lib/errors'
import { seasonFor } from '../../lib/season'
import { appLink, copyText, shareOrCopy } from '../../lib/share'
import { useNow } from '../../lib/useNow'
import { useAuth } from '../auth/authContext'
import { PersonAvatar } from '../auth/Avatar'
import { RequireStaff } from '../auth/guards'
import { useMemberPhotos } from '../auth/photo'
import { ROLE_LABELS, assignableRoles, displayName, invitableRoles, type AppRole } from '../auth/roles'
import { setCardValid, useMemberCards } from '../card/api'
import { formatMemberNumber } from '../card/logic'
import { useClubIdentity } from '../club/api'
import {
  createInvitation,
  isInvitationActive,
  revokeInvitation,
  setTeamCoach,
  updateMemberRole,
  useInvitations,
  useMembers,
  useTeamCoaches,
  useTeams,
  type Invitation,
} from './api'
import styles from './admin.module.css'

export function Component() {
  return (
    <RequireStaff>
      <MembersAdmin />
    </RequireStaff>
  )
}

function inviteUrl(inv: Invitation): string {
  return appLink(`/invitation/${inv.token}`)
}

function MembersAdmin() {
  const [flash, setFlash] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)
  return (
    <Page>
      <PageHeader title="Membres et invitations" back={{ to: '/admin', label: 'Administration' }} />
      {flash && <Notice tone={flash.tone}>{flash.text}</Notice>}
      <InvitationSection onMessage={setFlash} />
      <MembersSection onMessage={setFlash} />
    </Page>
  )
}

type OnMessage = (m: { tone: 'success' | 'error'; text: string }) => void

function InvitationSection({ onMessage }: { onMessage: OnMessage }) {
  const { role } = useAuth()
  const club = useClubIdentity()
  const queryClient = useQueryClient()
  const invitations = useInvitations()
  const allowed = invitableRoles(role)
  const [inviteRole, setInviteRole] = useState<AppRole>('joueur')
  const [kind, setKind] = useState<'unique' | 'groupe'>('unique')
  const [label, setLabel] = useState('')
  const [days, setDays] = useState('14')
  const [busy, setBusy] = useState(false)
  const [created, setCreated] = useState<Invitation | null>(null)

  async function share(inv: Invitation) {
    const result = await shareOrCopy({
      title: `Invitation — ${club.shortName}`,
      text: `Rejoins l’app du ${club.shortName} 📲`,
      url: inviteUrl(inv),
    })
    if (result === 'copied') onMessage({ tone: 'success', text: 'Lien copié : colle-le dans WhatsApp ou un SMS.' })
    if (result === 'failed') onMessage({ tone: 'error', text: 'Impossible de partager ou copier le lien sur cet appareil.' })
  }

  async function copy(inv: Invitation) {
    const ok = await copyText(inviteUrl(inv))
    onMessage(ok ? { tone: 'success', text: 'Lien copié.' } : { tone: 'error', text: 'Copie impossible sur cet appareil.' })
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      const inv = await createInvitation({
        role: inviteRole,
        label: label.trim() || null,
        max_uses: kind === 'unique' ? 1 : null,
        expires_at: new Date(Date.now() + Number(days) * 86_400_000).toISOString(),
      })
      setCreated(inv)
      setLabel('')
      await queryClient.invalidateQueries({ queryKey: ['admin', 'invitations'] })
    } catch (err) {
      onMessage({ tone: 'error', text: friendlyError(err) })
    } finally {
      setBusy(false)
    }
  }

  async function revoke(inv: Invitation) {
    if (!window.confirm('Désactiver ce lien ? Il ne fonctionnera plus.')) return
    try {
      await revokeInvitation(inv.id)
      await queryClient.invalidateQueries({ queryKey: ['admin', 'invitations'] })
      onMessage({ tone: 'success', text: 'Lien désactivé.' })
    } catch (err) {
      onMessage({ tone: 'error', text: friendlyError(err) })
    }
  }

  const active = (invitations.data ?? []).filter((inv) => isInvitationActive(inv))

  return (
    <>
      <Card title="Inviter quelqu’un">
        <form className={styles.form} onSubmit={submit}>
          <Field label="Rôle donné par le lien">
            {(a) => (
              <Select {...a} value={inviteRole} onChange={(e) => setInviteRole(e.target.value as AppRole)}>
                {allowed.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Segmented
            label="Type de lien"
            value={kind}
            onChange={setKind}
            options={[
              { value: 'unique', label: 'Une personne' },
              { value: 'groupe', label: 'Un groupe' },
            ]}
          />
          <p className={uiStyles.hint}>
            {kind === 'unique'
              ? 'Le lien ne sert qu’une fois.'
              : 'À partager dans le groupe WhatsApp de l’équipe : chacun peut l’utiliser jusqu’à expiration.'}
          </p>
          <Field label="Pour qui ?" optional hint="Pour t’y retrouver : « Kevin », « Groupe Seniors A »…">
            {(a) => <Input {...a} maxLength={80} value={label} onChange={(e) => setLabel(e.target.value)} />}
          </Field>
          <Field label="Valable">
            {(a) => (
              <Select {...a} value={days} onChange={(e) => setDays(e.target.value)}>
                <option value="7">7 jours</option>
                <option value="14">14 jours</option>
                <option value="30">30 jours</option>
              </Select>
            )}
          </Field>
          <Button type="submit" block loading={busy}>
            <Link2 size={20} aria-hidden="true" />
            Créer le lien d’invitation
          </Button>
        </form>
        {created && (
          <div className={styles.linkBox}>
            <strong>Lien prêt ({ROLE_LABELS[created.role].toLowerCase()}) :</strong>
            <span>{inviteUrl(created)}</span>
            <div className={styles.actions}>
              <Button onClick={() => void share(created)}>
                <Share2 size={18} aria-hidden="true" />
                Partager
              </Button>
              <Button variant="secondary" onClick={() => void copy(created)}>
                <Copy size={18} aria-hidden="true" />
                Copier
              </Button>
            </div>
          </div>
        )}
      </Card>

      <Card title={`Liens actifs (${active.length})`}>
        {invitations.isPending ? (
          <Spinner />
        ) : active.length === 0 ? (
          <p className={uiStyles.hint}>Aucun lien en cours.</p>
        ) : (
          <ul className={styles.list}>
            {active.map((inv) => (
              <li key={inv.id} className={styles.item}>
                <span className={styles.itemMain}>
                  <span className={styles.itemTitle}>{inv.label || (inv.max_uses === 1 ? 'Invitation personnelle' : 'Lien de groupe')}</span>
                  <span className={styles.itemMeta}>
                    <Badge tone="sky">{ROLE_LABELS[inv.role]}</Badge>
                    <span>
                      {inv.max_uses === null ? `${inv.use_count} utilisation(s)` : `${inv.use_count}/${inv.max_uses}`} · jusqu’au{' '}
                      {formatShortDay(new Date(inv.expires_at))}
                    </span>
                  </span>
                </span>
                <button type="button" className={styles.iconButton} aria-label="Partager le lien" onClick={() => void share(inv)}>
                  <Share2 size={18} aria-hidden="true" />
                </button>
                <button type="button" className={styles.iconButton} aria-label="Copier le lien" onClick={() => void copy(inv)}>
                  <Copy size={18} aria-hidden="true" />
                </button>
                <button type="button" className={styles.iconButton} aria-label="Désactiver le lien" onClick={() => void revoke(inv)}>
                  <XCircle size={18} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  )
}

function MembersSection({ onMessage }: { onMessage: OnMessage }) {
  const { role: myRole, isPresident, user } = useAuth()
  const queryClient = useQueryClient()
  const { data, isPending, isError, error } = useMembers()
  const teams = useTeams()
  const coaches = useTeamCoaches()
  const cards = useMemberCards()
  const photos = useMemberPhotos()
  const season = seasonFor(useNow(60_000))

  async function toggleCard(profileId: string, name: string, valid: boolean) {
    try {
      await setCardValid({ profileId }, valid)
      await queryClient.invalidateQueries({ queryKey: ['admin', 'member-cards'] })
    } catch (err) {
      onMessage({ tone: 'error', text: `${name} : ${friendlyError(err)}` })
    }
  }

  async function toggleTeam(teamId: number, profileId: string, name: string, assigned: boolean) {
    try {
      await setTeamCoach(teamId, profileId, assigned)
      await queryClient.invalidateQueries({ queryKey: ['admin', 'team-coaches'] })
    } catch (err) {
      onMessage({ tone: 'error', text: `${name} : ${friendlyError(err)}` })
    }
  }

  async function changeRole(id: string, name: string, role: AppRole) {
    if (!window.confirm(`Donner le rôle « ${ROLE_LABELS[role]} » à ${name} ?`)) return
    try {
      await updateMemberRole(id, role)
      await queryClient.invalidateQueries({ queryKey: ['admin', 'members'] })
      await queryClient.invalidateQueries({ queryKey: ['admin', 'team-coaches'] })
      await queryClient.invalidateQueries({ queryKey: ['profile'] })
      onMessage({ tone: 'success', text: `${name} est maintenant ${ROLE_LABELS[role].toLowerCase()}.` })
    } catch (err) {
      onMessage({ tone: 'error', text: friendlyError(err) })
    }
  }

  return (
    <Card title={`Comptes (${data?.length ?? 0})`}>
      <p className={uiStyles.hint}>
        {isPresident
          ? 'Coche « Inscrit » pour valider la carte de membre de la saison. Un coach gère les compos des équipes que tu lui confies.'
          : 'Coche « Inscrit » pour valider la carte de membre de la saison. Tu peux nommer supporters, joueurs et coachs, et confier des équipes aux coachs. Les rôles de dirigeant et de président relèvent du président.'}
      </p>
      {isPending ? (
        <Spinner />
      ) : isError ? (
        <Notice tone="error">{friendlyError(error)}</Notice>
      ) : (
        <ul className={styles.list}>
          {(data ?? []).map((m) => {
            const name = displayName(m)
            const options = m.id === user?.id && !isPresident ? [] : assignableRoles(myRole, m.role)
            const card = cards.data?.get(m.id)
            const myTeams = new Set((coaches.data ?? []).filter((c) => c.profile_id === m.id).map((c) => c.team_id))
            return (
              <li key={m.id} className={`${styles.item} ${styles.member}`}>
                <PersonAvatar photo={photos.data?.get(m.id)} person={m} size={44} />
                <span className={styles.itemMain}>
                  <span className={styles.itemTitle}>
                    {name}
                    {m.id === user?.id && ' (toi)'}
                  </span>
                  <span className={styles.itemMeta}>
                    {name !== m.email && <span>{m.email}</span>}
                    {m.last_sign_in_at && <span>· vu le {formatShortDay(new Date(m.last_sign_in_at))}</span>}
                  </span>
                </span>
                {options.length > 0 ? (
                  <select
                    className={`${uiStyles.input} ${styles.memberRole}`}
                    aria-label={`Rôle de ${name}`}
                    value={m.role}
                    onChange={(e) => void changeRole(m.id, name, e.target.value as AppRole)}
                  >
                    {options.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>
                ) : (
                  <Badge tone="sky">{ROLE_LABELS[m.role]}</Badge>
                )}
                {card && (
                  <label className={styles.teamChip}>
                    <input
                      type="checkbox"
                      checked={card.valid_season === season}
                      onChange={(e) => void toggleCard(m.id, name, e.target.checked)}
                    />
                    Inscrit {season} · n° {formatMemberNumber(card.member_number)}
                  </label>
                )}
                {m.role === 'coach' && (
                  <fieldset className={styles.coachTeams}>
                    <legend>Équipes confiées à {name}</legend>
                    {(teams.data ?? []).map((team) => (
                      <label key={team.id} className={styles.teamChip}>
                        <input
                          type="checkbox"
                          checked={myTeams.has(team.id)}
                          onChange={(e) => void toggleTeam(team.id, m.id, name, e.target.checked)}
                        />
                        {team.name}
                      </label>
                    ))}
                    {myTeams.size === 0 && <span className={uiStyles.hint}>Aucune équipe pour l’instant.</span>}
                  </fieldset>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
