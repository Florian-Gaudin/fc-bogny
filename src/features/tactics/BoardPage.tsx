import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Download, LayoutGrid, Plus, Share2, Trash2, Users, X } from 'lucide-react'
import { Button, Card, Field, Input, Notice, Page, PageHeader, Segmented, Select, Spinner } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { CLUB_ASSETS } from '../../config/club'
import { formatShortDay, formatTime } from '../../lib/dates'
import { useClubIdentity } from '../club/api'
import { useAllUpcomingMatches } from '../matches/api'
import { matchSides } from '../matches/format'
import { downloadBlob, lineupFileName, renderLineupImage, shareOrDownloadImage } from './exportImage'
import {
  FORMATIONS,
  addToBench,
  applyFormation,
  assignPlayer,
  clearSlot,
  moveSlot,
  newId,
  pruneLineup,
  removeFromBench,
  sortPlayers,
  toggleCaptain,
  type Format,
  type Lineup,
  type Squad,
} from './logic'
import { Pitch } from './Pitch'
import { PlayerPicker, type PickTarget } from './PlayerPicker'
import { useDeleteLineup, useLineups, useSaveLineup, useSaveSquad, useSquads } from './store'
import styles from './Tactics.module.css'

export function BoardPage() {
  const { id } = useParams()
  const lineups = useLineups()
  const squads = useSquads()
  if (lineups.isPending || squads.isPending) return <Spinner />
  const lineup = lineups.data?.find((l) => l.id === id)
  const squad = squads.data?.find((s) => s.id === lineup?.squadId)
  if (!lineup || !squad) {
    return (
      <Page>
        <PageHeader title="Compo introuvable" back={{ to: '/compo', label: 'Compos' }} />
        <Notice>Cette compo n’existe pas sur ce téléphone (les compos sont enregistrées sur l’appareil qui les a créées).</Notice>
      </Page>
    )
  }
  return <Board key={lineup.id} initial={pruneLineup(lineup, squad)} squad={squad} />
}

function Board({ initial, squad: initialSquad }: { initial: Lineup; squad: Squad }) {
  const club = useClubIdentity()
  const navigate = useNavigate()
  const saveLineup = useSaveLineup()
  const saveSquad = useSaveSquad()
  const deleteLineup = useDeleteLineup()
  const upcoming = useAllUpcomingMatches()
  const [lineup, setLineup] = useState(initial)
  const [squad, setSquad] = useState(initialSquad)
  const [target, setTarget] = useState<PickTarget | null>(null)
  const [busy, setBusy] = useState<'share' | 'download' | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const players = useMemo(() => new Map(squad.players.map((p) => [p.id, p])), [squad.players])

  // Enregistrement automatique sur l'appareil, peu après chaque changement
  const first = useRef(true)
  const { mutate } = saveLineup
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const t = setTimeout(() => mutate(lineup), 300)
    return () => clearTimeout(t)
  }, [lineup, mutate])

  const update = (fn: (l: Lineup) => Lineup) => setLineup((l) => fn(l))
  const placed = lineup.slots.filter((s) => s.playerId).length

  function pick(playerId: string) {
    if (!target) return
    update((l) => (target.kind === 'bench' ? addToBench(l, playerId) : assignPlayer(l, target.index, playerId)))
    setTarget(null)
  }

  function create(name: string, number: number | null) {
    const player = { id: newId(), name, number }
    const next = { ...squad, players: [...squad.players, player] }
    setSquad(next)
    saveSquad.mutate(next)
    pick(player.id)
  }

  const matchOptions = (upcoming.data ?? []).map((m) => {
    const [home, away] = matchSides(m, club.shortName)
    const kickoff = new Date(m.kickoff_at)
    return `${home} – ${away} · ${formatShortDay(kickoff)} ${formatTime(kickoff)}`
  })

  async function exportImage(mode: 'share' | 'download') {
    setBusy(mode)
    setMessage(null)
    try {
      const blob = await renderLineupImage({
        lineup,
        players: squad.players,
        squadName: squad.name,
        logoSrc: club.logoUrl ?? CLUB_ASSETS.logoScreen,
      })
      const file = lineupFileName(lineup)
      if (mode === 'download') downloadBlob(blob, file)
      else {
        const r = await shareOrDownloadImage(blob, file, lineup.matchLabel || lineup.name)
        if (r === 'downloaded') setMessage('Le partage direct n’est pas possible ici : l’image a été téléchargée.')
      }
    } catch {
      setMessage('L’image n’a pas pu être créée. Réessaie.')
    } finally {
      setBusy(null)
    }
  }

  const bench = sortPlayers(lineup.bench.map((id) => players.get(id)).filter((p) => p !== undefined))

  return (
    <Page>
      <PageHeader
        title={lineup.name}
        subtitle={`${squad.name} · ${lineup.formation} · ${placed}/${lineup.slots.length} placés`}
        back={{ to: '/compo', label: 'Compos' }}
      />

      <div className={styles.toolbar}>
        <Segmented<'11' | '8'>
          label="Jeu"
          value={String(lineup.format) as '11' | '8'}
          onChange={(v) => {
            const format = Number(v) as Format
            update((l) => applyFormation(l, FORMATIONS[format][0]!, format))
          }}
          options={[
            { value: '11', label: 'À 11' },
            { value: '8', label: 'À 8' },
          ]}
        />
        <Field label="Formation">
          {(a) => (
            <Select {...a} value={lineup.formation} onChange={(e) => update((l) => applyFormation(l, e.target.value))}>
              {FORMATIONS[lineup.format].map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>

      <div className={styles.board}>
        <Pitch
          lineup={lineup}
          players={players}
          onTap={(index) => setTarget({ kind: 'slot', index })}
          onMove={(index, x, y) => update((l) => moveSlot(l, index, x, y))}
        />
        <p className={uiStyles.hint}>Touche un rond pour choisir le joueur ; fais-le glisser pour ajuster sa place.</p>
      </div>

      <section className={styles.bench} aria-labelledby="bench-title">
        <div className={uiStyles.sectionHeader}>
          <h2 id="bench-title" className={uiStyles.sectionTitle}>
            Remplaçants
          </h2>
          <span className={uiStyles.sectionLink}>{bench.length}</span>
        </div>
        <ul className={styles.benchList}>
          {bench.map((p) => (
            <li key={p.id} className={styles.benchItem}>
              <span className="num">{p.number ?? '–'}</span>
              <span className={styles.benchName}>{p.name}</span>
              <button type="button" className={styles.benchRemove} aria-label={`Retirer ${p.name} du banc`} onClick={() => update((l) => removeFromBench(l, p.id))}>
                <X size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
          <li>
            <button type="button" className={styles.benchAdd} onClick={() => setTarget({ kind: 'bench' })}>
              <Plus size={18} aria-hidden="true" />
              Ajouter
            </button>
          </li>
        </ul>
      </section>

      <Card title="Image de la compo">
        <Field label="Titre de l’image" hint="Par exemple l’affiche du match. Sinon, le nom de la compo.">
          {(a) => (
            <Input
              {...a}
              list="compo-matches"
              value={lineup.matchLabel}
              maxLength={80}
              placeholder={lineup.name}
              onChange={(e) => update((l) => ({ ...l, matchLabel: e.target.value }))}
            />
          )}
        </Field>
        <datalist id="compo-matches">
          {matchOptions.map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
        <Button block loading={busy === 'share'} disabled={busy !== null} onClick={() => void exportImage('share')}>
          <Share2 size={20} aria-hidden="true" />
          Partager l’image (WhatsApp…)
        </Button>
        <Button block variant="secondary" loading={busy === 'download'} disabled={busy !== null} onClick={() => void exportImage('download')}>
          <Download size={20} aria-hidden="true" />
          Télécharger l’image
        </Button>
        {message && <Notice>{message}</Notice>}
      </Card>

      <Card title="Réglages">
        <Field label="Nom de la compo">
          {(a) => <Input {...a} value={lineup.name} maxLength={60} onChange={(e) => update((l) => ({ ...l, name: e.target.value || 'Compo' }))} />}
        </Field>
        <Button block variant="secondary" onClick={() => update((l) => applyFormation({ ...l }, l.formation))}>
          <LayoutGrid size={20} aria-hidden="true" />
          Replacer selon la formation
        </Button>
        <Link to={`/compo/effectif/${squad.id}`} className={`${uiStyles.button} ${uiStyles.secondary} ${uiStyles.block}`}>
          <Users size={20} aria-hidden="true" />
          Gérer l’effectif ({squad.players.length})
        </Link>
        {confirmDelete ? (
          <div className={styles.actionRow}>
            <Button
              variant="danger"
              onClick={() =>
                deleteLineup.mutate(lineup.id, {
                  onSuccess: () => {
                    void navigate('/compo')
                  },
                })
              }
            >
              Oui, supprimer
            </Button>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              Annuler
            </Button>
          </div>
        ) : (
          <Button block variant="ghost" onClick={() => setConfirmDelete(true)}>
            <Trash2 size={20} aria-hidden="true" />
            Supprimer la compo
          </Button>
        )}
      </Card>

      <PlayerPicker
        target={target}
        lineup={lineup}
        players={squad.players}
        onClose={() => setTarget(null)}
        onPick={pick}
        onCreate={create}
        onClear={() => {
          if (target?.kind === 'slot') update((l) => clearSlot(l, target.index))
          setTarget(null)
        }}
        onBench={() => {
          const id = target?.kind === 'slot' ? lineup.slots[target.index]?.playerId : null
          if (id) update((l) => addToBench(l, id))
          setTarget(null)
        }}
        onCaptain={() => {
          const id = target?.kind === 'slot' ? lineup.slots[target.index]?.playerId : null
          if (id) update((l) => toggleCaptain(l, id))
        }}
      />
    </Page>
  )
}
