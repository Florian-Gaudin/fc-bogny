import { useSearchParams } from 'react-router'
import { Trophy } from 'lucide-react'
import { Notice, Page, PageHeader, Spinner } from '../../components/ui'
import { formatMatchDay } from '../../lib/dates'
import { friendlyError } from '../../lib/errors'
import { ordinal } from '../fff/fff'
import { useStandings, type TeamStanding } from './api'
import styles from './Standings.module.css'

export function StandingsPage() {
  const { data, isPending, isError, error } = useStandings()
  const [params, setParams] = useSearchParams()

  if (isPending) return <Spinner />
  const standings = data ?? []
  const selectedId = Number(params.get('equipe'))
  const current = standings.find((s) => s.team_id === selectedId) ?? standings[0]

  return (
    <Page>
      <PageHeader title="Classements" back={{ to: '/', label: 'Accueil' }} />
      {isError ? (
        <Notice tone="error">{friendlyError(error)}</Notice>
      ) : standings.length === 0 || !current ? (
        <Notice>Les classements apparaîtront dès qu’un dirigeant aura fait la mise à jour depuis la FFF.</Notice>
      ) : (
        <>
          <div className={styles.tabs} role="tablist" aria-label="Équipe">
            {standings.map((s) => (
              <button
                key={s.team_id}
                type="button"
                role="tab"
                aria-selected={s.team_id === current.team_id}
                className={styles.tab}
                onClick={() => setParams({ equipe: String(s.team_id) }, { replace: true })}
              >
                {s.teamName}
              </button>
            ))}
          </div>
          <StandingTable standing={current} />
        </>
      )}
    </Page>
  )
}

function StandingTable({ standing }: { standing: TeamStanding }) {
  const penalties = standing.rows.filter((r) => r.penalty > 0)
  return (
    <section className={styles.card} aria-labelledby="standing-title">
      <header className={styles.head}>
        <Trophy size={22} aria-hidden="true" />
        <div>
          <h2 id="standing-title" className={styles.title}>
            {standing.competition}
            {standing.poule && <span className={styles.poule}> · {standing.poule}</span>}
          </h2>
          <p className={styles.meta}>
            {standing.matchday ? `Après la ${ordinal(standing.matchday)} journée` : 'Classement'}
            {standing.standings_date && ` · au ${formatMatchDay(new Date(`${standing.standings_date}T12:00:00Z`))}`}
          </p>
        </div>
      </header>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col" className={styles.num}>
                <abbr title="Rang">#</abbr>
              </th>
              <th scope="col" className={styles.team}>
                Équipe
              </th>
              <th scope="col" className={styles.pts}>
                <abbr title="Points">Pts</abbr>
              </th>
              <th scope="col">
                <abbr title="Matchs joués">J</abbr>
              </th>
              <th scope="col">
                <abbr title="Gagnés">G</abbr>
              </th>
              <th scope="col">
                <abbr title="Nuls">N</abbr>
              </th>
              <th scope="col">
                <abbr title="Perdus">P</abbr>
              </th>
              <th scope="col" className={styles.wide}>
                <abbr title="Buts pour">BP</abbr>
              </th>
              <th scope="col" className={styles.wide}>
                <abbr title="Buts contre">BC</abbr>
              </th>
              <th scope="col">
                <abbr title="Différence de buts">Diff</abbr>
              </th>
            </tr>
          </thead>
          <tbody>
            {standing.rows.map((r) => (
              <tr key={`${r.rank}-${r.name}`} className={r.isClub ? styles.club : r.withdrawn ? styles.withdrawn : undefined}>
                <td className={styles.num}>{r.rank}</td>
                <th scope="row" className={styles.team}>
                  {r.name}
                  {r.penalty > 0 && <span aria-label="pénalité"> *</span>}
                  {r.withdrawn && <span className={styles.note}> forfait général</span>}
                </th>
                <td className={styles.pts}>{r.points}</td>
                <td>{r.played}</td>
                <td>{r.won}</td>
                <td>{r.drawn}</td>
                <td>{r.lost}</td>
                <td className={styles.wide}>{r.gf}</td>
                <td className={styles.wide}>{r.ga}</td>
                <td>{r.diff > 0 ? `+${r.diff}` : r.diff}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {penalties.length > 0 && (
        <p className={styles.meta}>
          * Points de pénalité : {penalties.map((r) => `${r.name} (−${r.penalty})`).join(', ')}
        </p>
      )}
      <p className={styles.source}>Source : Fédération Française de Football</p>
    </section>
  )
}
