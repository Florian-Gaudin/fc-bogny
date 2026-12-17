import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Check, CloudOff, Copy, Download, LayoutGrid, Plus, Share2, Star, Trash2, Users, X } from 'lucide-react'
import { Button, Card, Field, Input, Notice, Page, PageHeader, Segmented, Select, TextArea } from '../../components/ui'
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
  duplicateLineup,
  moveSlot,
  newId,
  removeFromBench,
  sortPlayers,
  toggleCaptain,
  type Format,
  type Lineup,
  type Player,
  type Squad,
} from './logic'
import { Pitch } from './Pitch'
import { PlayerPicker, type PickTarget } from './PlayerPicker'
import styles from './Tactics.module.css'

export interface BoardProps {
  initial: Lineup
  squad: Squad
  /** Compo du club (partagée) ou enregistrée sur ce téléphone. */
  shared: boolean
  backTo: { to: string; label: string }
  squadLink: string
  persist: (lineup: Lineup) => Promise<void>
  /** Joueur créé depuis la compo. */
  persistSquad: (squad: Squad, added: Player) => Promise<void>
  /** Favori propre à la personne : enregistré à part de la compo. */
  persistFavorite: (favorite: boolean) => Promise<void>
  /** Crée une copie et renvoie l'adresse où l'ouvrir. */
  duplicate: (copy: Lineup) => Promise<string>
  remove: () => Promise<void>
}

type SaveState = 'saved' | 'saving' | 'error'

/** Tableau tactique : le même pour les compos du club et celles du téléphone. */
export function Board({
  initial,
  squad: initialSquad,
  shared,
  backTo,
  squadLink,
  persist,
  persistSquad,
  persistFavorite,
  duplicate,
  remove,
}: BoardProps) {
  const club = useClubIdentity()
  const navigate = useNavigate()
  const upcoming = useAllUpcomingMatches()
  const [lineup, setLineup] = useState(initial)
  const [squad, setSquad] = useState(initialSquad)
  const [target, setTarget] = useState<PickTarget | null>(null)
  const [busy, setBusy] = useState<'share' | 'download' | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const [favorite, setFavorite] = useState(initial.favorite)
  const [duplicating, setDuplicating] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  // Lu au moment d'enregistrer la compo, pour ne pas écraser un favori changé entre-temps
  const favoriteRef = useRef(initial.favorite)

  const players = useMemo(() => new Map(squad.players.map((p) => [p.id, p])), [squad.players])

  // Enregistrement automatique, peu après chaque changement
  const first = useRef(true)
  const persistRef = useRef(persist)
  useEffect(() => {
    persistRef.current = persist
  }, [persist])
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    setSaveState('saving')
    const t = setTimeout(() => {
      persistRef.current({ ...lineup, favorite: favoriteRef.current }).then(
        () => setSaveState('saved'),
        () => setSaveState('error'),
      )
    }, 400)
    return () => clearTimeout(t)
  }, [lineup])

  const update = (fn: (l: Lineup) => Lineup) => setLineup((l) => fn(l))
  const placed = lineup.slots.filter((s) => s.playerId).length

  function toggleFavorite() {
    const next = !favorite
    setActionError(null)
    setFavorite(next)
    favoriteRef.current = next
    persistFavorite(next).catch(() => {
      setFavorite(!next)
      favoriteRef.current = !next
      setActionError('Le favori n’a pas pu être enregistré. Vérifie le réseau.')
    })
  }

  async function makeCopy() {
    setDuplicating(true)
    setActionError(null)
    try {
      const to = await duplicate(duplicateLineup(lineup, `Compo du ${formatShortDay(new Date())}`))
      void navigate(to)
    } catch {
      setActionError('La copie n’a pas pu être créée. Vérifie le réseau.')
      setDuplicating(false)
    }
  }

  function pick(playerId: string) {
    if (!target) return
    update((l) => (target.kind === 'bench' ? addToBench(l, playerId) : assignPlayer(l, target.index, playerId)))
    setTarget(null)
  }

  function create(name: string, number: number | null) {
    const player = { id: newId(), name, number }
    const next = { ...squad, players: [...squad.players, player] }
    setSquad(next)
    persistSquad(next, player).catch(() => setSaveState('error'))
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
      <PageHeader title={lineup.name} subtitle={`${squad.name} · ${lineup.formation} · ${placed}/${lineup.slots.length} placés`} back={backTo} />

      <div className={styles.statusRow}>
        <div className={styles.statusActions}>
          <Button small variant={favorite ? 'primary' : 'secondary'} aria-pressed={favorite} onClick={toggleFavorite}>
            <Star size={18} aria-hidden="true" fill={favorite ? 'currentColor' : 'none'} />
            {favorite ? 'Favorite' : 'Favori'}
          </Button>
          <Button small variant="secondary" loading={duplicating} onClick={() => void makeCopy()}>
            <Copy size={18} aria-hidden="true" />
            Dupliquer
          </Button>
        </div>
        <span className={styles.saveState} role="status">
          {saveState === 'error' ? (
            <>
              <CloudOff size={16} aria-hidden="true" /> Non enregistrée{shared ? ' : vérifie le réseau' : ''}
            </>
          ) : saveState === 'saving' ? (
            'Enregistrement…'
          ) : (
            <>
              <Check size={16} aria-hidden="true" /> {shared ? 'Partagée avec le club' : 'Sur ce téléphone'}
            </>
          )}
        </span>
      </div>
      {actionError && <Notice tone="error">{actionError}</Notice>}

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
              Ajouter un remplaçant
            </button>
          </li>
        </ul>
      </section>

      <Card title="Notes">
        <Field label="Consignes, remarques" hint={`Pour toi${shared ? ' et les autres responsables de l’équipe' : ''} : elles n’apparaissent pas sur l’image partagée.`}>
          {(a) => (
            <TextArea
              {...a}
              rows={4}
              maxLength={2000}
              value={lineup.notes}
              placeholder="Coups de pied arrêtés, marquage, rappel de l’heure du rendez-vous…"
              onChange={(e) => update((l) => ({ ...l, notes: e.target.value }))}
            />
          )}
        </Field>
      </Card>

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
        <Link to={squadLink} className={`${uiStyles.button} ${uiStyles.secondary} ${uiStyles.block}`}>
          <Users size={20} aria-hidden="true" />
          Gérer l’effectif ({squad.players.length})
        </Link>
        {confirmDelete ? (
          <div className={styles.actionRow}>
            <Button variant="danger" onClick={() => void remove().then(() => navigate(backTo.to), () => setSaveState('error'))}>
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
