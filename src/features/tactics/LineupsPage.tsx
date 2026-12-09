import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { ChevronRight, ClipboardList, Plus, Users } from 'lucide-react'
import { Button, Card, Field, Input, Page, PageHeader, Segmented, Select, Spinner } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { formatShortDay } from '../../lib/dates'
import { useClubIdentity } from '../club/api'
import { createLineup, newId, type Format } from './logic'
import { useLineups, useSaveLineup, useSaveSquad, useSquads } from './store'
import styles from './Tactics.module.css'

const NEW_SQUAD = '__nouveau__'

/** Compos enregistrées sur ce téléphone, et création d'une nouvelle compo. */
export function LineupsPage() {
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
    <Page>
      <PageHeader title="Compo" subtitle="Place tes joueurs, choisis la formation et partage la compo en image. Tout reste sur ce téléphone, même sans réseau." />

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
          <Segmented<'11' | '8'>
            label="Jeu"
            value={String(format) as '11' | '8'}
            onChange={(v) => setFormat(Number(v) as Format)}
            options={[
              { value: '11', label: 'À 11' },
              { value: '8', label: 'À 8 (jeunes)' },
            ]}
          />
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
          <ul className={styles.rows}>
            {(lineups.data ?? []).map((l) => (
              <li key={l.id}>
                <Link to={`/compo/${l.id}`} className={styles.row}>
                  <ClipboardList size={22} aria-hidden="true" />
                  <span className={styles.rowText}>
                    <span className={styles.rowTitle}>{l.matchLabel || l.name}</span>
                    <span className={styles.rowMeta}>
                      {squadName(l.squadId)} · {l.formation} · modifiée le {formatShortDay(new Date(l.updatedAt))}
                    </span>
                  </span>
                  <ChevronRight size={20} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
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
    </Page>
  )
}
