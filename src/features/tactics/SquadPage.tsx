import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router'
import { ClipboardPaste, Trash2, UserPlus, X } from 'lucide-react'
import { Button, Card, Field, Input, Notice, Page, PageHeader, Spinner, TextArea } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { newId, parsePlayerLines, type Squad } from './logic'
import { putSquad, removeSquad, useLineups, useSquads } from './store'
import styles from './Tactics.module.css'

export function SquadPage() {
  const { id } = useParams()
  const squads = useSquads()
  if (squads.isPending) return <Spinner />
  const squad = squads.data?.find((s) => s.id === id)
  if (!squad) {
    return (
      <Page>
        <PageHeader title="Effectif introuvable" back={{ to: '/compo', label: 'Compos' }} />
        <Notice>Cet effectif n’existe pas sur ce téléphone.</Notice>
      </Page>
    )
  }
  return <LocalSquad squad={squad} />
}

function LocalSquad({ squad }: { squad: Squad }) {
  const queryClient = useQueryClient()
  const lineups = useLineups()
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['tactics'] })
  return (
    <SquadEditor
      key={squad.id}
      initial={squad}
      linkedLineups={(lineups.data ?? []).filter((l) => l.squadId === squad.id).length}
      persist={(s) => putSquad(s).then(refresh)}
      remove={() => removeSquad(squad.id).then(refresh)}
    />
  )
}

interface SquadEditorProps {
  initial: Squad
  persist: (squad: Squad) => Promise<void>
  remove: () => Promise<void>
  linkedLineups: number
}

function SquadEditor({ initial, persist, remove, linkedLineups }: SquadEditorProps) {
  const navigate = useNavigate()
  const [squad, setSquad] = useState(initial)
  const [saveError, setSaveError] = useState(false)
  const [paste, setPaste] = useState('')
  const [showPaste, setShowPaste] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const lastAdded = useRef<string | null>(null)

  // Enregistrement automatique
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
    const t = setTimeout(() => {
      persistRef.current(squad).then(
        () => setSaveError(false),
        () => setSaveError(true),
      )
    }, 500)
    return () => clearTimeout(t)
  }, [squad])

  useEffect(() => {
    if (lastAdded.current) {
      document.getElementById(`player-${lastAdded.current}`)?.focus()
      lastAdded.current = null
    }
  })

  const setPlayer = (id: string, patch: { name?: string; number?: number | null }) =>
    setSquad((s) => ({ ...s, players: s.players.map((p) => (p.id === id ? { ...p, ...patch } : p)) }))

  function addPlayer() {
    const id = newId()
    lastAdded.current = id
    setSquad((s) => ({ ...s, players: [...s.players, { id, name: '', number: null }] }))
  }

  function importPasted() {
    const parsed = parsePlayerLines(paste)
    if (parsed.length === 0) return
    setSquad((s) => ({ ...s, players: [...s.players, ...parsed.map((p) => ({ ...p, id: newId() }))] }))
    setPaste('')
    setShowPaste(false)
  }

  const used = linkedLineups

  return (
    <Page>
      <PageHeader title={squad.name || 'Effectif'} subtitle={`${squad.players.length} joueur(s) · enregistré sur ce téléphone`} back={{ to: '/compo', label: 'Compos' }} />

      <Card title="Nom">
        <Field label="Nom de l’effectif">
          {(a) => <Input {...a} value={squad.name} maxLength={40} onChange={(e) => setSquad((s) => ({ ...s, name: e.target.value }))} />}
        </Field>
      </Card>

      <Card title="Joueurs">
        {squad.players.length === 0 && <p className={uiStyles.hint}>Aucun joueur pour l’instant.</p>}
        <ul className={styles.squadList}>
          {squad.players.map((p) => (
            <li key={p.id} className={styles.squadRow}>
              <Input
                aria-label={`Numéro de ${p.name || 'ce joueur'}`}
                className={styles.numberInput}
                inputMode="numeric"
                maxLength={2}
                placeholder="N°"
                value={p.number ?? ''}
                onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, '')
                  setPlayer(p.id, { number: v ? Number(v) : null })
                }}
              />
              <Input
                id={`player-${p.id}`}
                aria-label="Nom du joueur"
                placeholder="Nom du joueur"
                maxLength={40}
                value={p.name}
                onChange={(e) => setPlayer(p.id, { name: e.target.value })}
              />
              <button
                type="button"
                className={styles.removeButton}
                aria-label={`Retirer ${p.name || 'ce joueur'} de l’effectif`}
                onClick={() => setSquad((s) => ({ ...s, players: s.players.filter((x) => x.id !== p.id) }))}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <Button block variant="secondary" onClick={addPlayer}>
          <UserPlus size={20} aria-hidden="true" />
          Ajouter un joueur
        </Button>
        {showPaste ? (
          <div className={styles.form}>
            <Field label="Liste de joueurs" hint="Un joueur par ligne, avec ou sans numéro : « 10 Dupont » ou « Dupont 10 ».">
              {(a) => <TextArea {...a} rows={6} value={paste} onChange={(e) => setPaste(e.target.value)} />}
            </Field>
            <Button block onClick={importPasted} disabled={!paste.trim()}>
              Ajouter ces joueurs
            </Button>
          </div>
        ) : (
          <Button block variant="ghost" onClick={() => setShowPaste(true)}>
            <ClipboardPaste size={20} aria-hidden="true" />
            Coller une liste de joueurs
          </Button>
        )}
      </Card>

      {saveError && <Notice tone="error">L’effectif n’a pas pu être enregistré. Tes modifications sont gardées tant que la page reste ouverte.</Notice>}

      {confirmDelete ? (
        <Notice tone="error">
          Supprimer l’effectif « {squad.name} »{used > 0 ? ` et ses ${used} compo(s)` : ''} ?
          <span className={styles.actionRow} style={{ marginTop: 'var(--space-3)' }}>
            <Button small variant="danger" onClick={() => void remove().then(() => navigate('/compo'))}>
              Oui, supprimer
            </Button>
            <Button small variant="ghost" onClick={() => setConfirmDelete(false)}>
              Annuler
            </Button>
          </span>
        </Notice>
      ) : (
        <Button block variant="ghost" onClick={() => setConfirmDelete(true)}>
          <Trash2 size={20} aria-hidden="true" />
          Supprimer l’effectif
        </Button>
      )}
    </Page>
  )
}
