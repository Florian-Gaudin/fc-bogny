import { Link } from "react-router";
import { useClubIdentity } from "../club/api";
import { PileCard } from "../home/Pile";
import {
  clubRow,
  rowsAroundClub,
  useStandings,
  type TeamStanding,
} from "./api";
import styles from "./StandingsSummary.module.css";

function useClubStandings() {
  const club = useClubIdentity();
  const { data } = useStandings();
  const withClub = (data ?? []).filter((s) => clubRow(s));
  const main =
    withClub.find((s) => s.teamName === club.firstTeamName) ?? withClub[0];
  return { withClub, main, clubName: club.shortName };
}

/** « 7e » en grand, le « e » en exposant. */
function Rank({ rank, className }: { rank: number; className: string }) {
  return (
    <span className={`${className} num`}>
      <span aria-hidden="true">
        {rank}
        <sup>{rank === 1 ? "er" : "e"}</sup>
      </span>
      <span className="visually-hidden">{rank === 1 ? "1er" : `${rank}e`}</span>
    </span>
  );
}

/** Accueil : la place de l'équipe première, entre ses deux voisins. */
export function StandingsSummary() {
  const { main, clubName } = useClubStandings();
  if (!main) return null;
  const row = clubRow(main)!;
  return (
    <PileCard
      id="summary-title"
      tone="rouge"
      title={`Classement · ${main.teamName}`}
      action={<Link to={`/classements?equipe=${main.team_id}`}>Tout voir</Link>}
    >
      <div className={styles.rank}>
        <Rank rank={row.rank} className={styles.huge ?? ""} />
        <p>
          <strong className={styles.points}>{row.points} points</strong>
          sur {main.rows.length} équipes
          <br />
          {[main.competition, main.matchday && `${main.matchday}e journée`]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      <Neighbours standing={main} clubName={clubName} />
    </PileCard>
  );
}

function Neighbours({
  standing,
  clubName,
}: {
  standing: TeamStanding;
  clubName: string;
}) {
  return (
    <span
      className={styles.rows}
      role="table"
      aria-label={`Classement ${standing.teamName}, autour du club`}
    >
      <span className="visually-hidden" role="row">
        <span role="columnheader">Rang</span>
        <span role="columnheader">Équipe</span>
        <span role="columnheader">Points</span>
      </span>
      {rowsAroundClub(standing.rows, 3).map((r) => (
        <span
          key={r.rank + r.name}
          role="row"
          className={r.isClub ? `${styles.row} ${styles.us}` : styles.row}
        >
          <span role="cell" className={`${styles.rowRank} num`}>
            {r.rank}
          </span>
          <span role="cell" className={styles.name}>
            {r.isClub ? clubName : r.name}
          </span>
          <span role="cell" className={`${styles.pts} num`}>
            {r.points}
          </span>
        </span>
      ))}
    </span>
  );
}

/** Accueil : la place de chaque équipe, en un coup d'œil. Bleu ciel : sur le podium. */
export function TeamsSummary() {
  const { withClub } = useClubStandings();
  if (withClub.length < 2) return null;
  return (
    <PileCard
      id="teams-title"
      tone="noir"
      title="Toutes les équipes"
      action={<Link to="/classements">Classements</Link>}
    >
      <ul className={styles.grid}>
        {withClub.map((s) => {
          const row = clubRow(s)!;
          return (
            <li key={s.team_id}>
              <Link
                to={`/classements?equipe=${s.team_id}`}
                className={
                  row.rank <= 3
                    ? `${styles.tile} ${styles.podium}`
                    : styles.tile
                }
              >
                <Rank rank={row.rank} className={styles.tileRank ?? ""} />
                <span className={styles.tileTeam}>{s.teamName}</span>
                <span className={styles.tilePts}>{row.points} pts</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </PileCard>
  );
}
