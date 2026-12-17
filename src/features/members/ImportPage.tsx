import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { FileUp, Upload } from 'lucide-react'
import { Button, Card, Field, Notice, Page, PageHeader, Select, Spinner, TextArea } from '../../components/ui'
import { buttonClass, uiStyles } from '../../components/ui/styles'
import { friendlyError } from '../../lib/errors'
import { useNow } from '../../lib/useNow'
import { useAuth } from '../auth/authContext'
import { useManagedTeams } from '../tactics/clubApi'
import { importRows, useMembers, useRefreshMembers } from './api'
import { RequireTeamManager } from './guard'
import { COLUMN_LABELS, buildRows, readTable, type Column, type ImportRow, type Table } from './importMembers'
import { KIND_LABELS, type Kind } from './logic'
import styles from './Members.module.css'

const BACK = { to: '/effectifs', label: 'Effectifs' }
const MAX_ROWS = 600

export function Component() {
  return (
    <RequireTeamManager>
      <ImportMembers />
    </RequireTeamManager>
  )
}

/** Les exports français sont souvent en Windows-1252 : on s'y rabat si ce n'est pas de l'UTF-8. */
async function readText(file: File): Promise<string> {
  const bytes = await file.arrayBuffer()
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

function ImportMembers() {
  const { isStaff } = useAuth()
  const members = useMembers()
  const teams = useManagedTeams()
  const refresh = useRefreshMembers()
  const now = useNow(60 * 60_000)
  const [text, setText] = useState('')
  const [table, setTable] = useState<Table | null>(null)
  const [teamId, setTeamId] = useState<string | null>(null)
  const [kind, setKind] = useState<Kind>('joueur')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)

  // Un coach importe toujours dans une de ses équipes
  const team = teamId ?? (isStaff ? '' : String(teams.data?.[0]?.id ?? ''))
  const rows = useMemo(
    () => (table && members.data && teams.data ? buildRows(table, teams.data, members.data, { teamId: team ? Number(team) : null, kind }, now) : []),
    [table, members.data, teams.data, team, kind, now],
  )

  if (members.isPending || teams.isPending) return <Spinner />
  if (members.isError || teams.isError) {
    return (
      <Page>
        <PageHeader title="Importer" back={BACK} />
        <Notice tone="error">{friendlyError(members.error ?? teams.error)}</Notice>
      </Page>
    )
  }

  function read(source: string) {
    setError(null)
    setDone(null)
    const next = readTable(source)
    if (!next || next.rows.length === 0) setError('Aucune ligne trouvée. Copie aussi la ligne des titres (Nom, Prénom…).')
    else if (next.rows.length > MAX_ROWS) setError(`Liste trop longue : ${MAX_ROWS} personnes au plus à la fois.`)
    else setTable(next)
  }

  const ok = rows.filter((r) => r.errors.length === 0)
  const bad = rows.filter((r) => r.errors.length > 0)
  const created = ok.filter((r) => !r.existing).length
  const nameKnown = table?.columns.some((c) => c === 'nom' || c === 'nom_prenom')

  async function save() {
    setBusy(true)
    setError(null)
    try {
      await importRows(ok)
      await refresh()
      setDone(`${created} fiche(s) créée(s), ${ok.length - created} complétée(s).`)
      setTable(null)
      setText('')
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Page>
      <PageHeader title="Importer une liste" subtitle="Depuis Footclubs, Excel ou une simple liste de noms." back={BACK} />

      {done && (
        <>
          <Notice tone="success">{done}</Notice>
          <Link to="/effectifs" className={buttonClass('primary', true)}>
            Voir les effectifs
          </Link>
        </>
      )}

      {!table ? (
        <Card title="1. Ta liste">
          <Field label="Colle ta liste ici" hint="Dans Excel, sélectionne le tableau avec ses titres, copie, puis colle. Ou une ligne par joueur : « 10 Jean Dupont ».">
            {(a) => <TextArea {...a} rows={7} value={text} onChange={(e) => setText(e.target.value)} />}
          </Field>
          <Button block disabled={!text.trim()} onClick={() => read(text)}>
            Lire la liste
          </Button>
          <label className={`${buttonClass('secondary', true)} ${styles.file}`}>
            <FileUp size={20} aria-hidden="true" />
            Ou choisir un fichier CSV
            <input
              type="file"
              accept=".csv,.txt,text/csv,text/plain"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) void readText(file).then(read, () => setError('Fichier illisible.'))
              }}
            />
          </label>
          <p className={uiStyles.hint}>Fichier Excel (.xlsx) ? Ouvre-le et copie-colle, ou enregistre-le au format CSV.</p>
        </Card>
      ) : (
        <>
          <Card title="2. Les colonnes">
            <p className={uiStyles.hint}>Vérifie que chaque colonne est bien comprise. De la date de naissance, seule l’année est gardée.</p>
            <ul className={styles.columns}>
              {table.headers.map((h, i) => (
                <li key={i}>
                  <span className={styles.columnName}>
                    <strong>{h || `Colonne ${i + 1}`}</strong>
                    <small>{table.rows.find((r) => r[i]?.trim())?.[i] ?? 'vide'}</small>
                  </span>
                  <Select
                    aria-label={`Contenu de la colonne ${h || i + 1}`}
                    value={table.columns[i]}
                    onChange={(e) => {
                      const value = e.target.value as Column
                      setTable({ ...table, columns: table.columns.map((c, k) => (k === i ? value : c === value && value !== 'ignorer' ? 'ignorer' : c)) })
                    }}
                  >
                    {Object.entries(COLUMN_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </li>
              ))}
            </ul>
            <div className={uiStyles.grid2}>
              <Field label="Équipe pour tous">
                {(a) => (
                  <Select {...a} value={team} onChange={(e) => setTeamId(e.target.value)}>
                    {isStaff && <option value="">Aucune</option>}
                    {teams.data.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              {isStaff && (
                <Field label="Type">
                  {(a) => (
                    <Select {...a} value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
                      {Object.entries(KIND_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>
              )}
            </div>
          </Card>

          <Card title="3. Vérifie et enregistre">
            {!nameKnown ? (
              <Notice tone="error">Indique quelle colonne contient le nom.</Notice>
            ) : (
              <>
                <p>
                  <strong>{created}</strong> nouvelle(s) fiche(s), <strong>{ok.length - created}</strong> à compléter
                  {bad.length > 0 && (
                    <>
                      , <strong className={styles.refusal}>{bad.length}</strong> ligne(s) écartée(s)
                    </>
                  )}
                  .
                </p>
                {bad.length > 0 && <RowList title="Lignes écartées" rows={bad} open />}
                {ok.length > 0 && <RowList title="Lignes à enregistrer" rows={ok} />}
                {error && <Notice tone="error">{error}</Notice>}
                <Button block disabled={ok.length === 0} loading={busy} onClick={() => void save()}>
                  <Upload size={20} aria-hidden="true" />
                  Enregistrer {ok.length} personne(s)
                </Button>
              </>
            )}
            <Button variant="ghost" block disabled={busy} onClick={() => setTable(null)}>
              Recommencer
            </Button>
          </Card>
        </>
      )}
      {!table && error && <Notice tone="error">{error}</Notice>}
    </Page>
  )
}

function RowList({ title, rows, open }: { title: string; rows: ImportRow[]; open?: boolean }) {
  return (
    <details className={styles.rows} open={open}>
      <summary>
        {title} ({rows.length})
      </summary>
      <ul>
        {rows.map((r) => (
          <li key={r.line}>
            <span>
              {r.name} {r.existing && <small>(fiche existante)</small>}
            </span>
            {r.errors.length > 0 && <small className={styles.refusal}>{r.errors.join(' · ')}</small>}
          </li>
        ))}
      </ul>
    </details>
  )
}
