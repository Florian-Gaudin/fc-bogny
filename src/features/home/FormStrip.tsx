import { Link } from "react-router";
import { formatShortDay } from "../../lib/dates";
import { useClubIdentity } from "../club/api";
import {
  matchOutcome,
  usePastMatches,
  type MatchWithTeam,
} from "../matches/api";
import { matchSides } from "../matches/format";
import styles from "./FormStrip.module.css";
import { PileCard } from "./Pile";

const LABELS = { V: "victoire", N: "nul", D: "défaite" } as const;
const WORDS = { V: "Victoire", N: "Match nul", D: "Défaite" } as const;

/** La forme de l'équipe première : ses 5 derniers résultats en barres, vers le haut si gagné. */
export function FormStrip() {
  const club = useClubIdentity();
  const { data } = usePastMatches();
  const played = (data ?? []).filter(
    (m) => m.status === "joue" && matchOutcome(m) !== null,
  );
  const firstTeam =
    played.find((m) => m.team?.name === club.firstTeamName)?.team ??
    played[0]?.team;
  if (!firstTeam) return null;
  const recent = played.filter((m) => m.team_id === firstTeam.id).slice(0, 5);
  const last = recent[0];
  if (!last) return null;
  const ordered = [...recent].reverse();

  return (
    <PileCard
      id="form-title"
      tone="clair"
      title={`La forme · ${firstTeam.name}`}
      action={
        <Link to={`/matchs?vue=resultats&equipe=${firstTeam.id}`}>
          Résultats
        </Link>
      }
    >
      <ol
        className={styles.chart}
        aria-label="5 derniers résultats, du plus ancien au plus récent"
      >
        {ordered.map((m) => (
          <Bar key={m.id} match={m} />
        ))}
      </ol>
      <p className={styles.last}>
        <span>
          Dernier match :{" "}
          <strong>
            {WORDS[matchOutcome(last)!]} {scoreLine(last, club.shortName)}
          </strong>
        </span>
        <span className={styles.date}>
          {formatShortDay(new Date(last.kickoff_at))}
        </span>
      </p>
    </PileCard>
  );
}

function scoreLine(m: MatchWithTeam, clubName: string): string {
  const [home, away] = matchSides(m, clubName);
  const [h, a] = m.is_home
    ? [m.score_for, m.score_against]
    : [m.score_against, m.score_for];
  return `${home} ${h}–${a} ${away}`;
}

function Bar({ match }: { match: MatchWithTeam }) {
  const outcome = matchOutcome(match)!;
  const diff = (match.score_for ?? 0) - (match.score_against ?? 0);
  // Hauteur selon l'écart, plafonnée : un 17–0 ne doit pas écraser le reste
  const height = Math.min(58, 12 + Math.abs(diff) * 14);
  const score = (
    <b className={`${styles.score} num`} aria-hidden="true">
      {match.score_for}–{match.score_against}
    </b>
  );
  const bar = (
    <s
      className={`${styles.bar} ${styles[outcome]}`}
      style={{ height }}
      aria-hidden="true"
    />
  );
  return (
    <li className={styles.item}>
      <span className={styles.up}>
        {diff >= 0 && score}
        {diff >= 0 && bar}
      </span>
      <span className={styles.down}>
        {diff < 0 && bar}
        {diff < 0 && score}
      </span>
      <small className={styles.opponent} aria-hidden="true">
        {match.opponent}
      </small>
      <span className="visually-hidden">
        {LABELS[outcome]} {match.score_for} à {match.score_against} contre{" "}
        {match.opponent}
      </span>
    </li>
  );
}
