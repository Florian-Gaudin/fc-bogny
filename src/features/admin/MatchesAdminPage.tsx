import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { FileUp, Plus, RefreshCw } from 'lucide-react'
import { Badge, Notice, Page, PageHeader, Segmented, Spinner } from '../../components/ui'
import { buttonClass } from '../../components/ui/styles'
import { formatShortDay, formatTime } from '../../lib/dates'
import { friendlyError } from '../../lib/errors'
import { useNow } from '../../lib/useNow'
import { RequireStaff } from '../auth/guards'
import { useClubIdentity } from '../club/api'
import { matchSides } from '../matches/format'
import { MATCH_DISPLAY_WINDOW_MS } from '../matches/api'
import { useAllMatches } from './api'
import { STATUS_LABELS } from './matchForm'
import styles from './admin.module.css'

export function Component() {
  return (
    <RequireStaff>
      <MatchesAdmin />
    </RequireStaff>
  )
}

function MatchesAdmin() {
  const club = useClubIdentity()
  const location = useLocation()
  const flash = (location.state as { flash?: string } | null)?.flash
  const [tab, setTab] = useState<'avenir' | 'passes'>('avenir')
  const { data, isPending, isError, error } = useAllMatches()

  const now = useNow(60_000)
  const threshold = now.getTime() - MATCH_DISPLAY_WINDOW_MS
  const upcoming = (data ?? []).filter((m) => new Date(m.kickoff_at).getTime() >= threshold)
  const past = (data ?? []).filter((m) => new Date(m.kickoff_at).getTime() < threshold).reverse()
  const list = tab === 'avenir' ? upcoming : past

  return (
    <Page>
      <PageHeader title="Matchs" back={{ to: '/admin', label: 'Administration' }} />
      {flash && <Notice tone="success">{flash}</Notice>}

      <div className={styles.actions}>
        <Link to="/admin/matchs/nouveau" className={buttonClass('primary')}>
          <Plus size={20} aria-hidden="true" />
          Nouveau match
        </Link>
        <Link to="/admin/matchs/import" className={buttonClass('secondary')}>
          <FileUp size={20} aria-hidden="true" />
          Importer un fichier
        </Link>
        <Link to="/admin/fff" className={buttonClass('secondary')}>
          <RefreshCw size={20} aria-hidden="true" />
          Synchroniser FFF
        </Link>
      </div>

      <Segmented
        label="Afficher"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'avenir', label: `À venir (${upcoming.length})` },
          { value: 'passes', label: `Passés (${past.length})` },
        ]}
      />

      {isPending ? (
        <Spinner />
      ) : isError ? (
        <Notice tone="error">{friendlyError(error)}</Notice>
      ) : list.length === 0 ? (
        <p className={styles.empty}>{tab === 'avenir' ? 'Aucun match à venir. Ajoute le prochain !' : 'Aucun match passé.'}</p>
      ) : (
        <ul className={styles.list}>
          {list.map((m) => {
            const kickoff = new Date(m.kickoff_at)
            const [home, away] = matchSides(m, club.shortName)
            const played = m.status === 'joue' && m.score_for !== null && m.score_against !== null
            const [homeScore, awayScore] = m.is_home ? [m.score_for, m.score_against] : [m.score_against, m.score_for]
            return (
              <li key={m.id}>
                <Link to={`/admin/matchs/${m.id}`} className={styles.item}>
                  <span className={styles.when}>
                    <strong>{formatShortDay(kickoff)}</strong>
                    {formatTime(kickoff)}
                  </span>
                  <span className={styles.itemMain}>
                    <span className={styles.itemTitle}>
                      {played ? `${home} ${homeScore} – ${awayScore} ${away}` : `${home} – ${away}`}
                    </span>
                    <span className={styles.itemMeta}>
                      {m.team && <Badge tone="sky">{m.team.name}</Badge>}
                      <span>{m.is_home ? 'Domicile' : 'Extérieur'}</span>
                      {m.status !== 'prevu' && m.status !== 'joue' && <Badge tone="red">{STATUS_LABELS[m.status]}</Badge>}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </Page>
  )
}
