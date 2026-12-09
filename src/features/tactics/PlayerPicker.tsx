import { useState, type FormEvent } from 'react'
import { Armchair, Crown, UserMinus, UserPlus } from 'lucide-react'
import { Button, Field, Input, Sheet } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { sortPlayers, type Lineup, type Player } from './logic'
import styles from './Tactics.module.css'

export type PickTarget = { kind: 'slot'; index: number } | { kind: 'bench' }

interface PlayerPickerProps {
  target: PickTarget | null
  lineup: Lineup
  players: Player[]
  onClose: () => void
  onPick: (playerId: string) => void
  onCreate: (name: string, number: number | null) => void
  onClear: () => void
  onBench: () => void
  onCaptain: () => void
}

/** Choix du joueur pour une place (ou pour le banc), avec ajout rapide d'un joueur. */
export function PlayerPicker({ target, lineup, players, onClose, onPick, onCreate, onClear, onBench, onCaptain }: PlayerPickerProps) {
  const slot = target?.kind === 'slot' ? lineup.slots[target.index] : undefined
  const current = slot?.playerId ? players.find((p) => p.id === slot.playerId) : undefined
  const title = target?.kind === 'bench' ? 'Ajouter un remplaçant' : `Poste : ${slot?.role ?? ''}`

  const where = (id: string): string | null => {
    const i = lineup.slots.findIndex((s) => s.playerId === id)
    if (i >= 0) return `Titulaire (${lineup.slots[i]!.role})`
    if (lineup.bench.includes(id)) return 'Remplaçant'
    return null
  }

  return (
    <Sheet open={target !== null} title={title} onClose={onClose}>
      {current && (
        <div className={styles.currentActions}>
          <p className={styles.currentName}>
            {current.number !== null && <span className="num">{current.number}</span>} {current.name}
          </p>
          <div className={styles.actionRow}>
            <Button small variant={lineup.captainId === current.id ? 'primary' : 'secondary'} onClick={onCaptain}>
              <Crown size={18} aria-hidden="true" />
              {lineup.captainId === current.id ? 'Capitaine' : 'Nommer capitaine'}
            </Button>
            <Button small variant="secondary" onClick={onBench}>
              <Armchair size={18} aria-hidden="true" />
              Sur le banc
            </Button>
            <Button small variant="ghost" onClick={onClear}>
              <UserMinus size={18} aria-hidden="true" />
              Libérer
            </Button>
          </div>
          <p className={uiStyles.hint}>Ou choisis un autre joueur pour cette place : les deux échangent.</p>
        </div>
      )}

      {players.length === 0 ? (
        <p className={uiStyles.hint}>L’effectif est vide : ajoute un premier joueur ci-dessous.</p>
      ) : (
        <ul className={styles.pickList}>
          {sortPlayers(players).map((p) => {
            const status = where(p.id)
            const selected = p.id === current?.id
            return (
              <li key={p.id}>
                <button type="button" className={styles.pickItem} aria-pressed={selected} onClick={() => onPick(p.id)} disabled={selected}>
                  <span className={`${styles.pickNumber} num`}>{p.number ?? '–'}</span>
                  <span className={styles.pickName}>{p.name}</span>
                  {status && <span className={styles.pickStatus}>{status}</span>}
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <QuickAdd onCreate={onCreate} />
    </Sheet>
  )
}

function QuickAdd({ onCreate }: { onCreate: (name: string, number: number | null) => void }) {
  const [name, setName] = useState('')
  const [number, setNumber] = useState('')

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    onCreate(name.trim().slice(0, 40), number ? Number(number) : null)
    setName('')
    setNumber('')
  }

  return (
    <form className={styles.quickAdd} onSubmit={submit}>
      <p className={styles.quickTitle}>Nouveau joueur</p>
      <div className={styles.quickRow}>
        <Field label="N°" optional>
          {(a) => <Input {...a} inputMode="numeric" maxLength={2} value={number} onChange={(e) => setNumber(e.target.value.replace(/\D/g, ''))} />}
        </Field>
        <Field label="Nom">
          {(a) => <Input {...a} value={name} maxLength={40} autoComplete="off" onChange={(e) => setName(e.target.value)} />}
        </Field>
      </div>
      <Button type="submit" block variant="secondary" disabled={!name.trim()}>
        <UserPlus size={20} aria-hidden="true" />
        Ajouter à l’effectif et placer
      </Button>
    </form>
  )
}
