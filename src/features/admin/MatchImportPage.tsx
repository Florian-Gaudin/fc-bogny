import { useState, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Download, FileUp } from 'lucide-react'
import { Button, Card, Notice, Page, PageHeader, Spinner } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { formatShortDay, formatTime } from '../../lib/dates'
import { friendlyError } from '../../lib/errors'
import { RequireStaff } from '../auth/guards'
import { csvTemplate, matchKey, parseMatchCsv, type ParsedRow } from '../matches/csvImport'
import { insertMatches, useAllMatches, useTeams } from './api'
import styles from './admin.module.css'

export function Component() {
  return (
    <RequireStaff>
      <MatchImport />
    </RequireStaff>
  )
}

function downloadTemplate(teamNames: string[]) {
  const blob = new Blob([csvTemplate(teamNames)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'modele-calendrier-fc-bogny.csv'
  document.body.append(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

function MatchImport() {
  const teams = useTeams()
  const existing = useAllMatches()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [fileName, setFileName] = useState<string | null>(null)
  const [rows, setRows] = useState<ParsedRow[]>([])
  const [headerErrors, setHeaderErrors] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (teams.isPending || existing.isPending) return <Spinner />
  const teamList = teams.data ?? []
  const existingKeys = new Set((existing.data ?? []).map(matchKey))

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError(null)
    setFileName(file.name)
    const text = await file.text()
    const parsed = parseMatchCsv(text, teamList)
    setRows(parsed.rows)
    setHeaderErrors(parsed.headerErrors)
  }

  const duplicates = rows.filter((r) => r.match && existingKeys.has(matchKey(r.match)))
  const toImport = rows.filter((r) => r.match && !existingKeys.has(matchKey(r.match)))
  const invalid = rows.filter((r) => r.errors.length > 0)

  async function runImport() {
    setBusy(true)
    setError(null)
    try {
      const count = await insertMatches(toImport.map((r) => r.match!))
      await queryClient.invalidateQueries({ queryKey: ['matches'] })
      navigate('/admin/matchs', { state: { flash: `${count} match${count > 1 ? 's' : ''} importé${count > 1 ? 's' : ''}.` } })
    } catch (err) {
      setError(friendlyError(err))
      setBusy(false)
    }
  }

  return (
    <Page>
      <PageHeader
        title="Importer le calendrier"
        subtitle="Ajoute tous les matchs d’une saison ou d’une phase en une fois."
        back={{ to: '/admin/matchs', label: 'Matchs' }}
      />

      <Card title="1. Prépare le fichier">
        <p>
          Télécharge le modèle, ouvre-le avec Excel, LibreOffice ou Google Sheets et remplis une ligne par match. Garde la
          première ligne telle quelle.
        </p>
        <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
          <li>
            <strong>equipe</strong> : le nom exact d’une équipe ({teamList.map((t) => t.name).join(', ') || 'aucune pour l’instant'})
          </li>
          <li>
            <strong>date</strong> : 12/12/2026 · <strong>coup_envoi</strong> et <strong>rendez_vous</strong> : 15:00
          </li>
          <li>
            <strong>lieu</strong> : Domicile ou Extérieur · <strong>competition</strong>, <strong>stade</strong>, <strong>adresse</strong> :
            facultatifs
          </li>
        </ul>
        <Button variant="secondary" block onClick={() => downloadTemplate(teamList.map((t) => t.name))}>
          <Download size={20} aria-hidden="true" />
          Télécharger le modèle
        </Button>
      </Card>

      <Card title="2. Choisis le fichier">
        <label className={`${uiStyles.button} ${uiStyles.primary} ${uiStyles.block}`}>
          <FileUp size={20} aria-hidden="true" />
          {fileName ? 'Choisir un autre fichier' : 'Choisir le fichier CSV'}
          <input type="file" accept=".csv,text/csv" onChange={(e) => void onFile(e)} className="visually-hidden" />
        </label>
        {fileName && <p className={uiStyles.hint}>Fichier : {fileName}</p>}
        <p className={uiStyles.hint}>Dans Excel : Fichier › Enregistrer sous › « CSV (séparateur : point-virgule) ».</p>
      </Card>

      {headerErrors.map((m) => (
        <Notice key={m} tone="error">
          {m}
        </Notice>
      ))}

      {rows.length > 0 && (
        <Card title="3. Vérifie et importe">
          <div className={uiStyles.row}>
            <span className={uiStyles.badge}>{toImport.length} à importer</span>
            {duplicates.length > 0 && <span className={uiStyles.badge}>{duplicates.length} déjà présent(s)</span>}
            {invalid.length > 0 && <span className={`${uiStyles.badge} ${uiStyles.badgeRed}`}>{invalid.length} avec erreur</span>}
          </div>
          <ul className={styles.preview}>
            {rows.map((r) => {
              const dup = Boolean(r.match && existingKeys.has(matchKey(r.match)))
              const tone = r.errors.length > 0 ? styles.previewError : dup ? styles.previewSkip : styles.previewOk
              const status = r.errors.length > 0 ? 'Erreur' : dup ? 'Déjà dans le calendrier : ignoré' : 'Prêt à importer'
              return (
                <li key={r.line} className={`${styles.previewItem} ${tone}`}>
                  <span className={styles.previewLine}>
                    Ligne {r.line} · {status}
                  </span>
                  {r.match ? (
                    <span>
                      <strong>{r.teamName}</strong> {r.match.is_home ? 'reçoit' : 'se déplace chez'} {r.match.opponent}
                      <br />
                      {formatShortDay(new Date(r.match.kickoff_at))} à {formatTime(new Date(r.match.kickoff_at))}
                    </span>
                  ) : (
                    r.teamName && <strong>{r.teamName}</strong>
                  )}
                  {r.errors.length > 0 && (
                    <ul className={styles.previewErrors}>
                      {r.errors.map((m) => (
                        <li key={m}>{m}</li>
                      ))}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
          {invalid.length > 0 && (
            <Notice>Les lignes en erreur seront ignorées. Tu peux corriger le fichier et le choisir à nouveau.</Notice>
          )}
          {error && <Notice tone="error">{error}</Notice>}
          <Button block loading={busy} disabled={toImport.length === 0} onClick={() => void runImport()}>
            Importer {toImport.length} match{toImport.length > 1 ? 's' : ''}
          </Button>
        </Card>
      )}
    </Page>
  )
}
