import { useSearchParams } from 'react-router'
import { ChevronDown, Table2, Trophy } from 'lucide-react'
import { Notice, Page, Spinner } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { formatMatchDay } from '../../lib/dates'
import { friendlyError } from '../../lib/errors'
import { ordinal } from '../fff/fff'
import { clubRow, useStandings, type TeamStanding } from './api'
import { clubGaps } from './gaps'
import styles from './Standings.module.css'

/** « 7e » en grand, le « e » en exposant ; lu « 7e ». */
function Rank({ rank, className }: { rank: number; className?: string }) {
  return (
    <span className={className}>
      <span aria-hidden="true">
        {rank}
        <sup>{rank === 1 ? 'er' : 'e'}</sup>
      </span>
      <span className="visually-hidden">{ordinal(rank)}</span>
    </span>
  )
}

export function StandingsPage() {
  const { data, isPending, isError, error } = useStandings()
  const [params, setParams] = useSearchParams()

  if (isPending) return <Spinner />
  const standings = data ?? []
  const selectedId = Number(params.get('equipe'))
  const current = standings.find((s) => s.team_id === selectedId) ?? standings[0]

  return (
    <Page>
      <header className={`${uiStyles.night} ${styles.hero}`}>
        <h1 className={styles.pageTitle}>Classements</h1>
        {standings.length > 1 && current && (
          <div className={styles.teams} role="group" aria-label="Équipe">
            {standings.map((s) => {
              const row = clubRow(s)
              return (
                <button
                  key={s.team_id}
                  type="button"
                  aria-pressed={s.team_id === current.team_id}
                  className={row && row.rank <= 3 ? `${styles.teamCard} ${styles.podium}` : styles.teamCard}
                  onClick={() => setParams({ equipe: String(s.team_id) }, { replace: true })}
                >
                  {row ? <Rank rank={row.rank} className={styles.teamRank} /> : <span className={styles.teamRank}>–</span>}
                  <span>{s.teamName}</span>
                </button>
              )
            })}
          </div>
        )}
      </header>
      {isError ? (
        <Notice tone="error">{friendlyError(error)}</Notice>
      ) : standings.length === 0 || !current ? (
        <Notice>Les classements apparaîtront dès qu’un dirigeant aura fait la mise à jour depuis la FFF.</Notice>
      ) : (
        <>
          <ClubPlace standing={current} />
          <Race standing={current} />
          <details className={styles.details}>
            <summary>
              <Table2 size={22} aria-hidden="true" />
              <span>
                <strong className={styles.whenClosed}>Voir le tableau complet</strong>
                <strong className={styles.whenOpen}>Masquer le tableau complet</strong>
                <small>Victoires, nuls, défaites, buts</small>
              </span>
              <ChevronDown size={22} aria-hidden="true" className={styles.chevron} />
            </summary>
            <StandingTable standing={current} />
          </details>
        </>
      )}
    </Page>
  )
}

/** La place du club en très grand, et les deux écarts qui comptent. */
function ClubPlace({ standing }: { standing: TeamStanding }) {
  const row = clubRow(standing)
  const context = [standing.competition, standing.poule, standing.matchday && `${ordinal(standing.matchday)} journée`].filter(Boolean).join(' · ')
  if (!row) {
    return (
      <section className={`${uiStyles.night} ${styles.place}`} aria-label={`Classement ${standing.teamName}`}>
        <p className={styles.context}>{context}</p>
        <p>Le club n’apparaît pas encore dans ce classement.</p>
      </section>
    )
  }
  return (
    <section className={`${uiStyles.night} ${styles.place}`} aria-label={`Place des ${standing.teamName}`}>
      <p className={styles.context}>{context}</p>
      <div className={styles.rankLine}>
        <Rank rank={row.rank} className={`${styles.bigRank} num`} />
        <p>
          <strong className={styles.points}>{row.points} points</strong>
          {standing.teamName} · {row.played} matchs
          <br />
          {row.won} V · {row.drawn} N · {row.lost} D
        </p>
      </div>
      <ul className={styles.gaps}>
        {clubGaps(standing.rows).map((g) => (
          <li key={g.label}>
            <strong className="num">{g.points === 0 ? 'À égalité' : `${g.points} pt${g.points > 1 ? 's' : ''}`}</strong>
            <span>{g.points === 0 ? g.label.replace(/^du /, 'avec le ').replace(/^d’avance sur /, 'avec ') : g.label}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Les points en barres : l'écart avec le leader et les voisins se voit d'un coup d'œil. */
function Race({ standing }: { standing: TeamStanding }) {
  const max = Math.max(1, ...standing.rows.map((r) => r.points))
  return (
    <section aria-labelledby="race-title">
      <div className={uiStyles.sectionHeader}>
        <h2 id="race-title" className={uiStyles.sectionTitle}>
          La course aux points
        </h2>
      </div>
      <ol className={styles.race}>
        {standing.rows.map((r) => (
          <li key={`${r.rank}-${r.name}`} className={[r.isClub && styles.raceUs, r.rank === 1 && !r.isClub && styles.raceLead, r.withdrawn && styles.raceOut].filter(Boolean).join(' ')}>
            <span className={`${styles.raceRank} num`}>{r.rank}</span>
            <span className={styles.track}>
              <span className={styles.fill} style={{ width: `${Math.max(6, Math.round((Math.max(0, r.points) / max) * 100))}%` }} />
              <span className={styles.raceLabel}>
                <span className={styles.raceName}>
                  {r.name}
                  {r.penalty > 0 && ' *'}
                  {r.withdrawn && ' (forfait général)'}
                </span>
                <strong className="num">
                  {r.points}
                  <span className="visually-hidden"> points</span>
                </strong>
              </span>
            </span>
          </li>
        ))}
      </ol>
    </section>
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
