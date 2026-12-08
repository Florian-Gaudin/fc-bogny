import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { CalendarCheck } from 'lucide-react'
import { Notice, Page, PageHeader, Segmented, Spinner } from '../../components/ui'
import { friendlyError } from '../../lib/errors'
import { useTeams } from '../admin/api'
import { matchOutcome, useAllUpcomingMatches, usePastMatches, type MatchWithTeam } from './api'
import { MatchListItem } from './MatchListItem'
import styles from './MatchesPage.module.css'

const monthFormatter = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', month: 'long', year: 'numeric' })

function groupByMonth(matches: MatchWithTeam[]): [string, MatchWithTeam[]][] {
  const groups = new Map<string, MatchWithTeam[]>()
  for (const m of matches) {
    const key = monthFormatter.format(new Date(m.kickoff_at))
    groups.set(key, [...(groups.get(key) ?? []), m])
  }
  return [...groups]
}

export function MatchesPage() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('vue') === 'resultats' ? 'resultats' : 'avenir'
  const teamId = Number(params.get('equipe')) || null
  const teams = useTeams()
  const upcoming = useAllUpcomingMatches()
  const past = usePastMatches()
  const query = tab === 'avenir' ? upcoming : past

  const list = useMemo(
    () => (query.data ?? []).filter((m) => !teamId || m.team_id === teamId),
    [query.data, teamId],
  )

  // Bilan de la sélection (résultats uniquement)
  const record = useMemo(() => {
    const r = { V: 0, N: 0, D: 0 }
    if (tab === 'resultats') for (const m of list) if (m.status === 'joue') { const o = matchOutcome(m); if (o) r[o]++ }
    return r
  }, [list, tab])

  function update(next: Record<string, string | null>) {
    const p = new URLSearchParams(params)
    for (const [k, v] of Object.entries(next)) {
      if (v === null) p.delete(k)
      else p.set(k, v)
    }
    setParams(p, { replace: true })
  }

  return (
    <Page>
      <PageHeader title="Matchs" />
      <Segmented
        label="Afficher"
        value={tab}
        onChange={(v) => update({ vue: v === 'resultats' ? 'resultats' : null })}
        options={[
          { value: 'avenir', label: 'À venir' },
          { value: 'resultats', label: 'Résultats' },
        ]}
      />

      {(teams.data?.length ?? 0) > 1 && (
        <div className={styles.chips} role="tablist" aria-label="Équipe">
          <button type="button" role="tab" aria-selected={!teamId} className={styles.chip} onClick={() => update({ equipe: null })}>
            Toutes
          </button>
          {teams.data?.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={teamId === t.id}
              className={styles.chip}
              onClick={() => update({ equipe: String(t.id) })}
            >
              {t.name}
            </button>
          ))}
        </div>
      )}

      {tab === 'resultats' && record.V + record.N + record.D > 0 && (
        <p className={styles.record} aria-label={`${record.V} victoires, ${record.N} nuls, ${record.D} défaites`}>
          <span className={`${styles.outcome} ${styles.oV}`}>{record.V} V</span>
          <span className={`${styles.outcome} ${styles.oN}`}>{record.N} N</span>
          <span className={`${styles.outcome} ${styles.oD}`}>{record.D} D</span>
        </p>
      )}

      {query.isPending ? (
        <Spinner />
      ) : query.isError ? (
        <Notice tone="error">{friendlyError(query.error)}</Notice>
      ) : list.length === 0 ? (
        <p className={styles.empty}>{tab === 'avenir' ? 'Aucun match programmé pour le moment.' : 'Aucun résultat pour le moment.'}</p>
      ) : (
        groupByMonth(list).map(([month, matches]) => (
          <section key={month} className={styles.group} aria-label={month}>
            <h2 className={styles.month}>{month}</h2>
            <ul className={styles.list}>
              {matches.map((m) => (
                <li key={m.id}>
                  <MatchListItem match={m} showTeam={!teamId} />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      {tab === 'avenir' && (
        <Link to="/calendrier" className={styles.subscribe}>
          <CalendarCheck size={18} aria-hidden="true" />
          Recevoir tous les matchs dans mon agenda
        </Link>
      )}
    </Page>
  )
}
