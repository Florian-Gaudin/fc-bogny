import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { CalendarCheck } from 'lucide-react'
import { Notice, Page, Spinner } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { friendlyError } from '../../lib/errors'
import { useTeams } from '../admin/api'
import { matchOutcome, useAllUpcomingMatches, usePastMatches, type MatchWithTeam } from './api'
import { MatchCard } from './MatchCard'
import { MatchResult, MatchTicket } from './MatchListItem'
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

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`

export function MatchesPage() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('vue') === 'resultats' ? 'resultats' : 'avenir'
  const teamId = Number(params.get('equipe')) || null
  const teams = useTeams()
  const upcoming = useAllUpcomingMatches()
  const past = usePastMatches()
  const query = tab === 'avenir' ? upcoming : past

  const all = useMemo(() => (query.data ?? []).filter((m) => !teamId || m.team_id === teamId), [query.data, teamId])
  // À venir : le premier match joué normalement passe en affiche, en haut
  const next = tab === 'avenir' ? all.find((m) => m.status === 'prevu') : undefined
  const list = next ? all.filter((m) => m.id !== next.id) : all

  // Bilan de la sélection (résultats uniquement)
  const record = useMemo(() => {
    const r = { V: 0, N: 0, D: 0 }
    if (tab === 'resultats') for (const m of all) if (m.status === 'joue') { const o = matchOutcome(m); if (o) r[o]++ }
    return r
  }, [all, tab])

  function update(change: Record<string, string | null>) {
    const p = new URLSearchParams(params)
    for (const [k, v] of Object.entries(change)) {
      if (v === null) p.delete(k)
      else p.set(k, v)
    }
    setParams(p, { replace: true })
  }

  return (
    <Page>
      <header className={`${uiStyles.night} ${styles.hero}`}>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>Matchs</h1>
          <Link to="/calendrier" className={styles.agenda}>
            <CalendarCheck size={16} aria-hidden="true" />
            Dans mon agenda
          </Link>
        </div>
        {next && (
          <section aria-label="Prochain match" className={styles.next}>
            <p className={styles.kicker}>Prochain match</p>
            <MatchCard match={next} />
          </section>
        )}
        <div className={styles.segment} role="group" aria-label="Afficher">
          <button type="button" aria-pressed={tab === 'avenir'} onClick={() => update({ vue: null })}>
            À venir
          </button>
          <button type="button" aria-pressed={tab === 'resultats'} onClick={() => update({ vue: 'resultats' })}>
            Résultats
          </button>
        </div>
        {(teams.data?.length ?? 0) > 1 && (
          <div className={styles.chips} role="group" aria-label="Équipe">
            <button type="button" aria-pressed={!teamId} className={styles.chip} onClick={() => update({ equipe: null })}>
              Toutes
            </button>
            {teams.data?.map((t) => (
              <button key={t.id} type="button" aria-pressed={teamId === t.id} className={styles.chip} onClick={() => update({ equipe: String(t.id) })}>
                {t.name}
              </button>
            ))}
          </div>
        )}
      </header>

      {tab === 'resultats' && record.V + record.N + record.D > 0 && (
        <p className={styles.tally} aria-label={`${record.V} victoires, ${record.N} nuls, ${record.D} défaites`}>
          <span className={styles.oV} aria-hidden="true">
            <strong className="num">{record.V}</strong>
            {record.V > 1 ? 'victoires' : 'victoire'}
          </span>
          <span className={styles.oN} aria-hidden="true">
            <strong className="num">{record.N}</strong>
            {record.N > 1 ? 'nuls' : 'nul'}
          </span>
          <span className={styles.oD} aria-hidden="true">
            <strong className="num">{record.D}</strong>
            {record.D > 1 ? 'défaites' : 'défaite'}
          </span>
        </p>
      )}

      {query.isPending ? (
        <Spinner />
      ) : query.isError ? (
        <Notice tone="error">{friendlyError(query.error)}</Notice>
      ) : all.length === 0 ? (
        <p className={styles.empty}>{tab === 'avenir' ? 'Aucun match programmé pour le moment.' : 'Aucun résultat pour le moment.'}</p>
      ) : (
        groupByMonth(list).map(([month, matches]) => (
          <section key={month} className={styles.group} aria-label={month}>
            <h2 className={styles.month}>
              {month.replace(/ \d{4}$/, '')}
              <small>{plural(matches.length, 'match')}</small>
            </h2>
            <ul className={styles.list}>
              {matches.map((m) => (
                <li key={m.id}>{tab === 'avenir' ? <MatchTicket match={m} showTeam={!teamId} /> : <MatchResult match={m} showTeam={!teamId} />}</li>
              ))}
            </ul>
          </section>
        ))
      )}

    </Page>
  )
}
