import { useState, type FormEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { Button, Card, Field, Input, Notice, Page, PageHeader, Segmented, Select, Spinner } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { friendlyError } from '../../lib/errors'
import { RequireStaff } from '../auth/guards'
import { useClubIdentity } from '../club/api'
import { deleteMatch, fetchMatch, saveMatch, useAllMatches, useTeams, type Team } from './api'
import {
  STATUS_LABELS,
  emptyMatchForm,
  formToPayload,
  matchToForm,
  validateMatchForm,
  type MatchFormErrors,
  type MatchFormValues,
  type MatchStatus,
} from './matchForm'
import styles from './admin.module.css'

export function Component() {
  return (
    <RequireStaff>
      <MatchFormLoader />
    </RequireStaff>
  )
}

function MatchFormLoader() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const wantsScore = searchParams.has('score')
  const matchId = id && /^\d+$/.test(id) ? Number(id) : null
  const club = useClubIdentity()
  const teams = useTeams()
  const match = useQuery({
    queryKey: ['matches', 'one', matchId],
    queryFn: () => fetchMatch(matchId as number),
    enabled: matchId !== null,
  })

  if (teams.isPending || (matchId !== null && match.isPending)) return <Spinner />
  if (teams.isError) return <Notice tone="error">{friendlyError(teams.error)}</Notice>
  if (matchId !== null && (match.isError || !match.data)) {
    return <Notice tone="error">{match.isError ? friendlyError(match.error) : 'Ce match n’existe plus.'}</Notice>
  }

  const teamList = teams.data ?? []
  const first = teamList[0]
  const initial = match.data
    ? matchToForm(match.data, club.stadiumName)
    : emptyMatchForm(first ? String(first.id) : '', first?.default_competition ?? '')
  // Arrivée depuis « Saisir le score » : le match passe à « Joué » pour afficher les champs du score
  if (match.data && wantsScore && initial.status === 'prevu') initial.status = 'joue'

  return <MatchForm key={matchId ?? 'nouveau'} matchId={matchId} initial={initial} teams={teamList} />
}

function MatchForm({ matchId, initial, teams }: { matchId: number | null; initial: MatchFormValues; teams: Team[] }) {
  const club = useClubIdentity()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const allMatches = useAllMatches()
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<MatchFormErrors>({})
  const [busy, setBusy] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const opponents = [...new Set((allMatches.data ?? []).map((m) => m.opponent))].sort((a, b) => a.localeCompare(b, 'fr'))
  const competitions = [
    ...new Set([...teams.map((t) => t.default_competition), ...(allMatches.data ?? []).map((m) => m.competition)].filter(Boolean)),
  ] as string[]

  function set<K extends keyof MatchFormValues>(key: K, value: MatchFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  function changeTeam(teamId: string) {
    const previous = teams.find((t) => String(t.id) === values.teamId)
    const next = teams.find((t) => String(t.id) === teamId)
    setValues((v) => ({
      ...v,
      teamId,
      // La compétition suit l'équipe, sauf si elle a été modifiée à la main
      competition: !v.competition || v.competition === previous?.default_competition ? (next?.default_competition ?? '') : v.competition,
    }))
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const found = validateMatchForm(values)
    setErrors(found)
    if (Object.keys(found).length > 0) return
    setBusy(true)
    setServerError(null)
    try {
      await saveMatch(formToPayload(values), matchId ?? undefined)
      await queryClient.invalidateQueries({ queryKey: ['matches'] })
      navigate('/admin/matchs', { state: { flash: matchId ? 'Match modifié.' : 'Match ajouté au calendrier.' } })
    } catch (err) {
      setServerError(friendlyError(err))
      setBusy(false)
    }
  }

  async function remove() {
    if (!matchId || !window.confirm('Supprimer définitivement ce match ?\nPour un match qui n’aura pas lieu, tu peux plutôt choisir « Annulé ».')) return
    setBusy(true)
    try {
      await deleteMatch(matchId)
      await queryClient.invalidateQueries({ queryKey: ['matches'] })
      navigate('/admin/matchs', { state: { flash: 'Match supprimé.' } })
    } catch (err) {
      setServerError(friendlyError(err))
      setBusy(false)
    }
  }

  const showVenueFields = !values.isHome || values.customVenue

  return (
    <Page>
      <PageHeader title={matchId ? 'Modifier le match' : 'Nouveau match'} back={{ to: '/admin/matchs', label: 'Matchs' }} />
      {teams.length === 0 ? (
        <Notice tone="error">Crée d’abord une équipe dans Administration › Équipes.</Notice>
      ) : (
        <form className={styles.form} onSubmit={submit} noValidate>
          <Card>
            <Field label="Équipe" error={errors.teamId}>
              {(a) => (
                <Select {...a} value={values.teamId} onChange={(e) => changeTeam(e.target.value)}>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Segmented
              label="Le match se joue"
              value={values.isHome ? 'dom' : 'ext'}
              onChange={(v) => set('isHome', v === 'dom')}
              options={[
                { value: 'dom', label: 'À domicile' },
                { value: 'ext', label: 'À l’extérieur' },
              ]}
            />
            <Field label="Adversaire" error={errors.opponent}>
              {(a) => (
                <>
                  <Input {...a} list="adversaires" autoCapitalize="words" value={values.opponent} onChange={(e) => set('opponent', e.target.value)} />
                  <datalist id="adversaires">
                    {opponents.map((o) => (
                      <option key={o} value={o} />
                    ))}
                  </datalist>
                </>
              )}
            </Field>
            <Field label="Compétition" optional>
              {(a) => (
                <>
                  <Input {...a} list="competitions" value={values.competition} onChange={(e) => set('competition', e.target.value)} />
                  <datalist id="competitions">
                    {competitions.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </>
              )}
            </Field>
          </Card>

          <Card title="Quand ?">
            <Field label="Date" error={errors.date}>
              {(a) => <Input {...a} type="date" value={values.date} onChange={(e) => set('date', e.target.value)} />}
            </Field>
            <div className={uiStyles.grid2}>
              <Field label="Coup d’envoi" error={errors.kickoff}>
                {(a) => <Input {...a} type="time" step={300} value={values.kickoff} onChange={(e) => set('kickoff', e.target.value)} />}
              </Field>
              <Field label="Rendez-vous" hint="Facultatif" error={errors.meeting}>
                {(a) => <Input {...a} type="time" step={300} value={values.meeting} onChange={(e) => set('meeting', e.target.value)} />}
              </Field>
            </div>
          </Card>

          <Card title="Où ?">
            {values.isHome && (
              <label className={uiStyles.check}>
                <input type="checkbox" checked={values.customVenue} onChange={(e) => set('customVenue', e.target.checked)} />
                <span>
                  Pas au {club.stadiumName} <span className={uiStyles.optional}>(terrain annexe, tournoi…)</span>
                </span>
              </label>
            )}
            {showVenueFields ? (
              <>
                <Field label="Stade" optional>
                  {(a) => <Input {...a} value={values.venueName} onChange={(e) => set('venueName', e.target.value)} placeholder="Stade municipal" />}
                </Field>
                <Field label="Adresse" optional hint="Sert aux boutons Maps et Waze." error={errors.venueAddress}>
                  {(a) => <Input {...a} value={values.venueAddress} onChange={(e) => set('venueAddress', e.target.value)} placeholder="Rue du stade, 08000 Ville" />}
                </Field>
              </>
            ) : (
              <p>
                <strong>{club.stadiumName}</strong>
                <br />
                <span className={uiStyles.subtitle}>{club.stadiumAddress}</span>
              </p>
            )}
          </Card>

          {matchId && (
            <Card title="Statut">
              <Field label="Où en est ce match ?">
                {(a) => (
                  <Select {...a} value={values.status} onChange={(e) => set('status', e.target.value as MatchStatus)}>
                    {(Object.keys(STATUS_LABELS) as MatchStatus[]).map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABELS[s]}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              {values.status === 'joue' && (
                <>
                  <div className={uiStyles.grid2}>
                    <Field label={`Buts ${club.shortName}`} error={errors.scoreFor}>
                      {(a) => <Input {...a} inputMode="numeric" maxLength={2} value={values.scoreFor} onChange={(e) => set('scoreFor', e.target.value.replace(/\D/g, ''))} />}
                    </Field>
                    <Field label={`Buts ${values.opponent || 'adversaire'}`} error={errors.scoreAgainst}>
                      {(a) => <Input {...a} inputMode="numeric" maxLength={2} value={values.scoreAgainst} onChange={(e) => set('scoreAgainst', e.target.value.replace(/\D/g, ''))} />}
                    </Field>
                  </div>
                  <Field label="Buteurs" optional hint="Exemple : Martin (2), Dupont">
                    {(a) => <Input {...a} value={values.scorers} onChange={(e) => set('scorers', e.target.value)} />}
                  </Field>
                </>
              )}
            </Card>
          )}

          {serverError && <Notice tone="error">{serverError}</Notice>}
          <div className={styles.formActions}>
            <Button type="submit" block loading={busy}>
              {matchId ? 'Enregistrer les modifications' : 'Ajouter le match'}
            </Button>
            {matchId && (
              <Button variant="danger" block disabled={busy} onClick={() => void remove()}>
                <Trash2 size={18} aria-hidden="true" />
                Supprimer le match
              </Button>
            )}
          </div>
        </form>
      )}
    </Page>
  )
}
