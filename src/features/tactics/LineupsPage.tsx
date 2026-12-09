import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { ChevronRight, ClipboardList, Plus, Star, Users } from 'lucide-react'
import { Button, Card, Field, Input, Notice, Page, PageHeader, Segmented, Select, Spinner } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { formatShortDay } from '../../lib/dates'
import { friendlyError } from '../../lib/errors'
import { useClubIdentity } from '../club/api'
import { createClubLineup, useClubLineups, useClubTactics, useManagedTeams } from './clubApi'
import { createLineup, newId, type Format, type Lineup } from './logic'
import { useLineups, useSaveLineup, useSaveSquad, useSquads } from './store'
import styles from './Tactics.module.css'

const NEW_SQUAD = '__nouveau__'

export function LineupsPage() {
  const { enabled } = useClubTactics()
  return (
    <Page>
      <PageHeader
        title="Compo"
        subtitle={
          enabled
            ? 'Prépare les compos de tes équipes et partage-les en image. Elles sont partagées avec les autres responsables de l’équipe.'
            : 'Place tes joueurs, choisis la formation et partage la compo en image. Tout reste sur ce téléphone, même sans réseau.'
        }
      />
      {enabled ? (
        <>
          <ClubLineups />
          <details className={styles.personal}>
            <summary>Compos personnelles sur ce téléphone</summary>
            <LocalLineups />
          </details>
        </>
      ) : (
        <LocalLineups />
      )}
    </Page>
  )
}

/* ---------- Compos du club ---------- */

function ClubLineups() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const teams = useManagedTeams()
  const lineups = useClubLineups()
  const [teamId, setTeamId] = useState('')
  const [format, setFormat] = useState<Format | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (teams.isPending || lineups.isPending) return <Spinner />
  if (teams.isError || lineups.isError) return <Notice tone="error">{friendlyError(teams.error ?? lineups.error)}</Notice>
  const teamList = teams.data ?? []
  if (teamList.length === 0) {
    return <Notice>Aucune équipe ne t’est encore confiée. Demande à un dirigeant de te l’attribuer (Administration › Membres).</Notice>
  }
  const team = teamList.find((t) => String(t.id) === teamId) ?? teamList[0]!
  const chosenFormat = format ?? team.format

  async function start(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const draft = createLineup(String(team.id), chosenFormat, `Compo du ${formatShortDay(new Date())}`)
      const id = await createClubLineup(draft)
      await queryClient.invalidateQueries({ queryKey: ['tactics', 'club', 'lineups'] })
      void navigate(`/compo/club/${id}`)
    } catch (err) {
      setError(friendlyError(err))
      setBusy(false)
    }
  }

  return (
    <>
      <Card title="Nouvelle compo">
        <form className={styles.form} onSubmit={(e) => void start(e)}>
          <Field label="Équipe">
            {(a) => (
              <Select
                {...a}
                value={String(team.id)}
                onChange={(e) => {
                  setTeamId(e.target.value)
                  setFormat(null)
                }}
              >
                {teamList.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <FormatChoice value={chosenFormat} onChange={setFormat} />
          {error && <Notice tone="error">{error}</Notice>}
          <Button type="submit" block loading={busy}>
            <Plus size={20} aria-hidden="true" />
            Créer la compo
          </Button>
        </form>
      </Card>

      {(lineups.data ?? []).length > 0 && (
        <section aria-labelledby="club-lineups-title">
          <div className={uiStyles.sectionHeader}>
            <h2 id="club-lineups-title" className={uiStyles.sectionTitle}>
              Compos du club
            </h2>
          </div>
          <LineupRows lineups={lineups.data ?? []} link={(l) => `/compo/club/${l.id}`} teamName={(l) => l.teamName} />
        </section>
      )}

      <section aria-labelledby="rosters-title">
        <div className={uiStyles.sectionHeader}>
          <h2 id="rosters-title" className={uiStyles.sectionTitle}>
            Effectifs
          </h2>
        </div>
        <ul className={styles.rows}>
          {teamList.map((t) => (
            <li key={t.id}>
              <Link to={`/compo/equipe/${t.id}`} className={styles.row}>
                <Users size={22} aria-hidden="true" />
                <span className={styles.rowText}>
                  <span className={styles.rowTitle}>{t.name}</span>
                  <span className={styles.rowMeta}>Joueurs et numéros de l’équipe</span>
                </span>
                <ChevronRight size={20} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

function FormatChoice({ value, onChange }: { value: Format; onChange: (f: Format) => void }) {
  return (
    <Segmented<'11' | '8'>
      label="Jeu"
      value={String(value) as '11' | '8'}
      onChange={(v) => onChange(Number(v) as Format)}
      options={[
        { value: '11', label: 'À 11' },
        { value: '8', label: 'À 8 (jeunes)' },
      ]}
    />
  )
}

function LineupRows<T extends Lineup>({ lineups, link, teamName }: { lineups: T[]; link: (l: T) => string; teamName: (l: T) => string }) {
  return (
    <ul className={styles.rows}>
      {lineups.map((l) => (
        <li key={l.id}>
          <Link to={link(l)} className={styles.row}>
            {l.favorite ? <Star size={22} aria-label="Favorite" className={styles.star} fill="currentColor" /> : <ClipboardList size={22} aria-hidden="true" />}
            <span className={styles.rowText}>
              <span className={styles.rowTitle}>{l.matchLabel || l.name}</span>
              <span className={styles.rowMeta}>
                {teamName(l)} · {l.formation} · modifiée le {formatShortDay(new Date(l.updatedAt))}
                {l.notes && ' · notes'}
              </span>
            </span>
            <ChevronRight size={20} aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  )
}

/* ---------- Compos sur ce téléphone (sans compte, hors ligne) ---------- */

function LocalLineups() {
  const club = useClubIdentity()
  const navigate = useNavigate()
  const lineups = useLineups()
  const squads = useSquads()
  const saveLineup = useSaveLineup()
  const saveSquad = useSaveSquad()
  const [squadId, setSquadId] = useState<string>('')
  const [newSquadName, setNewSquadName] = useState('')
  const [format, setFormat] = useState<Format>(11)

  if (lineups.isPending || squads.isPending) return <Spinner />
  const squadList = squads.data ?? []
  const chosen = squadId || squadList[0]?.id || NEW_SQUAD
  const squadName = (id: string) => squadList.find((s) => s.id === id)?.name ?? '?'

  async function start(e: FormEvent) {
    e.preventDefault()
    let id = chosen
    if (id === NEW_SQUAD) {
      id = newId()
      await saveSquad.mutateAsync({ id, name: newSquadName.trim() || club.firstTeamName, players: [], updatedAt: 0 })
    }
    const lineup = createLineup(id, format, `Compo du ${formatShortDay(new Date())}`)
    await saveLineup.mutateAsync(lineup)
    void navigate(`/compo/${lineup.id}`)
  }

  return (
    <>
      <Card title="Nouvelle compo">
        <form className={styles.form} onSubmit={(e) => void start(e)}>
          <Field label="Effectif">
            {(a) => (
              <Select {...a} value={chosen} onChange={(e) => setSquadId(e.target.value)}>
                {squadList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.players.length} joueurs)
                  </option>
                ))}
                <option value={NEW_SQUAD}>Nouvel effectif…</option>
              </Select>
            )}
          </Field>
          {chosen === NEW_SQUAD && (
            <Field label="Nom de l’effectif" hint="Par exemple Seniors A, U15… Tu ajouteras les joueurs en plaçant la compo.">
              {(a) => <Input {...a} value={newSquadName} maxLength={40} placeholder={club.firstTeamName} onChange={(e) => setNewSquadName(e.target.value)} />}
            </Field>
          )}
          <FormatChoice value={format} onChange={setFormat} />
          <Button type="submit" block loading={saveLineup.isPending || saveSquad.isPending}>
            <Plus size={20} aria-hidden="true" />
            Créer la compo
          </Button>
        </form>
      </Card>

      {(lineups.data ?? []).length > 0 && (
        <section aria-labelledby="lineups-title">
          <div className={uiStyles.sectionHeader}>
            <h2 id="lineups-title" className={uiStyles.sectionTitle}>
              Mes compos
            </h2>
          </div>
          <LineupRows lineups={lineups.data ?? []} link={(l) => `/compo/${l.id}`} teamName={(l) => squadName(l.squadId)} />
        </section>
      )}

      {squadList.length > 0 && (
        <section aria-labelledby="squads-title">
          <div className={uiStyles.sectionHeader}>
            <h2 id="squads-title" className={uiStyles.sectionTitle}>
              Effectifs
            </h2>
          </div>
          <ul className={styles.rows}>
            {squadList.map((s) => (
              <li key={s.id}>
                <Link to={`/compo/effectif/${s.id}`} className={styles.row}>
                  <Users size={22} aria-hidden="true" />
                  <span className={styles.rowText}>
                    <span className={styles.rowTitle}>{s.name}</span>
                    <span className={styles.rowMeta}>{s.players.length} joueur(s)</span>
                  </span>
                  <ChevronRight size={20} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
