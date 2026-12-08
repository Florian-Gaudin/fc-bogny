import { useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react'
import { Badge, Button, Card, Field, Input, Notice, Page, PageHeader, Segmented, Spinner } from '../../components/ui'
import { friendlyError } from '../../lib/errors'
import { RequireStaff } from '../auth/guards'
import { deleteTeam, saveTeam, swapTeams, useTeams, type Team } from './api'
import styles from './admin.module.css'

const CATEGORIES = ['Seniors', 'Vétérans', 'Féminines', 'U19', 'U18', 'U17', 'U16', 'U15', 'U14', 'U13', 'U12', 'U11', 'U10', 'U9', 'U8', 'U7', 'U6']

export function Component() {
  return (
    <RequireStaff>
      <TeamsAdmin />
    </RequireStaff>
  )
}

function TeamsAdmin() {
  const { data, isPending, isError, error } = useTeams()
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)
  const teams = data ?? []

  async function refresh(text: string) {
    await queryClient.invalidateQueries({ queryKey: ['teams'] })
    await queryClient.invalidateQueries({ queryKey: ['matches'] })
    setEditing(null)
    setMessage({ tone: 'success', text })
  }

  async function move(index: number, delta: -1 | 1) {
    const a = teams[index]
    const b = teams[index + delta]
    if (!a || !b) return
    try {
      // Positions identiques (anciennes données) : on les rend distinctes avant l'échange
      if (a.sort_order === b.sort_order) {
        await Promise.all(teams.map((t, i) => saveTeam({ name: t.name, category: t.category, sort_order: i + 1 }, t.id)))
        await queryClient.invalidateQueries({ queryKey: ['teams'] })
        return
      }
      await swapTeams(a, b)
      await queryClient.invalidateQueries({ queryKey: ['teams'] })
    } catch (err) {
      setMessage({ tone: 'error', text: friendlyError(err) })
    }
  }

  async function remove(team: Team) {
    if (!window.confirm(`Supprimer l’équipe « ${team.name} » ?`)) return
    try {
      await deleteTeam(team.id)
      await refresh('Équipe supprimée.')
    } catch (err) {
      setMessage({
        tone: 'error',
        text: (err as { code?: string }).code === '23503'
          ? `« ${team.name} » a des matchs dans le calendrier : supprime-les ou change leur équipe d’abord.`
          : friendlyError(err),
      })
    }
  }

  return (
    <Page>
      <PageHeader title="Équipes" subtitle="L’ordre choisi ici est celui des listes de l’app." back={{ to: '/admin', label: 'Administration' }} />
      {message && <Notice tone={message.tone}>{message.text}</Notice>}

      {editing === 'new' ? (
        <TeamForm nextOrder={(teams.at(-1)?.sort_order ?? 0) + 1} onCancel={() => setEditing(null)} onSaved={() => void refresh('Équipe créée.')} />
      ) : (
        <Button block onClick={() => setEditing('new')}>
          <Plus size={20} aria-hidden="true" />
          Nouvelle équipe
        </Button>
      )}

      {isPending ? (
        <Spinner />
      ) : isError ? (
        <Notice tone="error">{friendlyError(error)}</Notice>
      ) : (
        <ul className={styles.list}>
          {teams.map((team, index) =>
            editing === team.id ? (
              <li key={team.id} style={{ padding: 'var(--space-3)' }}>
                <TeamForm team={team} nextOrder={team.sort_order} onCancel={() => setEditing(null)} onSaved={() => void refresh('Équipe modifiée.')} />
              </li>
            ) : (
              <li key={team.id} className={styles.item}>
                <span className={styles.itemMain}>
                  <span className={styles.itemTitle}>{team.name}</span>
                  <span className={styles.itemMeta}>
                    <Badge tone="sky">{team.category}</Badge>
                    <span>Foot à {team.format}</span>
                    {team.default_competition && <span>· {team.default_competition}</span>}
                  </span>
                </span>
                <button type="button" className={styles.iconButton} aria-label={`Monter ${team.name}`} disabled={index === 0} onClick={() => void move(index, -1)}>
                  <ArrowUp size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={styles.iconButton}
                  aria-label={`Descendre ${team.name}`}
                  disabled={index === teams.length - 1}
                  onClick={() => void move(index, 1)}
                >
                  <ArrowDown size={18} aria-hidden="true" />
                </button>
                <button type="button" className={styles.iconButton} aria-label={`Modifier ${team.name}`} onClick={() => setEditing(team.id)}>
                  <Pencil size={18} aria-hidden="true" />
                </button>
                <button type="button" className={styles.iconButton} aria-label={`Supprimer ${team.name}`} onClick={() => void remove(team)}>
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              </li>
            ),
          )}
        </ul>
      )}
    </Page>
  )
}

function TeamForm({ team, nextOrder, onCancel, onSaved }: { team?: Team; nextOrder: number; onCancel: () => void; onSaved: () => void }) {
  const [name, setName] = useState(team?.name ?? '')
  const [category, setCategory] = useState(team?.category ?? 'Seniors')
  const [format, setFormat] = useState<'11' | '8'>(team?.format === '8' ? '8' : '11')
  const [competition, setCompetition] = useState(team?.default_competition ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim() || !category.trim()) {
      setError('Le nom et la catégorie sont obligatoires.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await saveTeam(
        { name: name.trim(), category: category.trim(), format, default_competition: competition.trim() || null, sort_order: nextOrder },
        team?.id,
      )
      onSaved()
    } catch (err) {
      setError(friendlyError(err))
      setBusy(false)
    }
  }

  return (
    <Card title={team ? `Modifier ${team.name}` : 'Nouvelle équipe'}>
      <form className={styles.form} onSubmit={submit}>
        <Field label="Nom de l’équipe" hint="Exemple : Seniors B, U13 Filles…">
          {(a) => <Input {...a} required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />}
        </Field>
        <Field label="Catégorie">
          {(a) => (
            <>
              <Input {...a} list="categories" required value={category} onChange={(e) => setCategory(e.target.value)} />
              <datalist id="categories">
                {CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </>
          )}
        </Field>
        <Segmented
          label="Format"
          value={format}
          onChange={setFormat}
          options={[
            { value: '11', label: 'Foot à 11' },
            { value: '8', label: 'Foot à 8' },
          ]}
        />
        <Field label="Championnat habituel" optional hint="Proposé automatiquement à la création d’un match.">
          {(a) => <Input {...a} value={competition} onChange={(e) => setCompetition(e.target.value)} placeholder="District 1 Ardennes" />}
        </Field>
        {error && <Notice tone="error">{error}</Notice>}
        <div className={styles.actions}>
          <Button type="submit" loading={busy}>
            Enregistrer
          </Button>
          <Button variant="secondary" onClick={onCancel} disabled={busy}>
            Annuler
          </Button>
        </div>
      </form>
    </Card>
  )
}
