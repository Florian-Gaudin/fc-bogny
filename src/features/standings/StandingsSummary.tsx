import { Link } from 'react-router'
import { PileCard } from '../home/Pile'
import { clubRow, useStandings } from './api'
import styles from './StandingsSummary.module.css'


/** « 7e » en grand, le « e » en exposant. */
function Rank({ rank, className }: { rank: number; className: string }) {
  return (
    <span className={`${className} num`}>
      <span aria-hidden="true">
        {rank}
        <sup>{rank === 1 ? 'er' : 'e'}</sup>
      </span>
      <span className="visually-hidden">{rank === 1 ? '1er' : `${rank}e`}</span>
    </span>
  )
}

/** Accueil : la place de chaque équipe, en un coup d'œil. Bleu ciel : sur le podium. */
export function TeamsSummary() {
  const { data } = useStandings()
  const withClub = (data ?? []).filter((s) => clubRow(s))
  if (withClub.length < 2) return null
  return (
    <PileCard id="teams-title" tone="rouge" title="Toutes les équipes" action={<Link to="/classements">Classements</Link>}>
      <ul className={styles.grid}>
        {withClub.map((s) => {
          const row = clubRow(s)!
          return (
            <li key={s.team_id}>
              <Link to={`/classements?equipe=${s.team_id}`} className={row.rank <= 3 ? `${styles.tile} ${styles.podium}` : styles.tile}>
                <Rank rank={row.rank} className={styles.tileRank ?? ''} />
                <span className={styles.tileTeam}>{s.teamName}</span>
                <span className={styles.tilePts}>{row.points} pts</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </PileCard>
  )
}
