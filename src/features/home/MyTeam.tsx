import { useState } from 'react'
import { Link } from 'react-router'
import { CalendarDays, ChevronRight, Trophy } from 'lucide-react'
import { Select } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { formatShortDay, formatTime } from '../../lib/dates'
import { useTeams } from '../admin/api'
import { ordinal } from '../fff/fff'
import { matchOutcome, useAllUpcomingMatches, usePastMatches } from '../matches/api'
import { clubRow, useStandings } from '../standings/api'
import { useManagedTeams } from '../tactics/clubApi'
import styles from './HomeRows.module.css'

const KEY = 'fcb:mon-equipe'

function readTeam(): string {
  try {
    return localStorage.getItem(KEY) ?? ''
  } catch {
    return ''
  }
}

const RESULT = { V: 'Victoire', N: 'Match nul', D: 'Défaite' } as const

/** L'équipe suivie sur ce téléphone : prochain match, dernier résultat, classement. Sans compte. */
export function MyTeam() {
  const teams = useTeams()
  const managed = useManagedTeams()
  const past = usePastMatches()
  const upcoming = useAllUpcomingMatches()
  const standings = useStandings()
  const [chosen, setChosen] = useState(readTeam)
  const [choosing, setChoosing] = useState(false)

  const list = teams.data ?? []
  if (list.length === 0) return null
  // Un coach d'une seule équipe la suit d'office
  const own = managed.data?.length === 1 ? String(managed.data[0]!.id) : ''
  const team = list.find((t) => String(t.id) === (chosen || own))

  function choose(id: string) {
    setChosen(id)
    setChoosing(false)
    try {
      if (id) localStorage.setItem(KEY, id)
      else localStorage.removeItem(KEY)
    } catch {
      // navigation privée : le choix dure le temps de la visite
    }
  }

  if (!team || choosing) {
    return (
      <section aria-labelledby="my-team-title">
        <div className={uiStyles.sectionHeader}>
          <h2 id="my-team-title" className={uiStyles.sectionTitle}>
            Mon équipe
          </h2>
        </div>
        <div className={styles.choose}>
          <p>Choisis l’équipe à suivre : ses matchs et ses résultats t’attendront ici.</p>
          <Select aria-label="Équipe à suivre" value={team ? String(team.id) : ''} onChange={(e) => choose(e.target.value)}>
            <option value="">Choisir une équipe…</option>
            {list.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
        </div>
      </section>
    )
  }

  const next = (upcoming.data ?? []).find((m) => m.team_id === team.id)
  const last = (past.data ?? []).find((m) => m.team_id === team.id && m.status === 'joue' && matchOutcome(m) !== null)
  const table = (standings.data ?? []).find((s) => s.team_id === team.id)
  const row = table && clubRow(table)

  return (
    <section aria-labelledby="my-team-title">
      <div className={uiStyles.sectionHeader}>
        <h2 id="my-team-title" className={uiStyles.sectionTitle}>
          Mon équipe · {team.name}
        </h2>
        <button type="button" className={`${uiStyles.sectionLink} ${styles.change}`} onClick={() => setChoosing(true)}>
          Changer
        </button>
      </div>
      <ul className={styles.rows}>
        <li>
          <Link to={`/matchs?equipe=${team.id}`} className={styles.row}>
            <span className={`${styles.mark} ${styles.rouge}`}>
              <CalendarDays size={22} aria-hidden="true" />
            </span>
            <span className={styles.text}>
              <strong>{next ? `${next.is_home ? 'Reçoit' : 'Va à'} ${next.opponent}` : 'Pas de match programmé'}</strong>
              <span>{next ? `${formatShortDay(new Date(next.kickoff_at))} à ${formatTime(new Date(next.kickoff_at))}` : 'Le calendrier arrivera de la FFF'}</span>
            </span>
            <ChevronRight size={20} aria-hidden="true" />
          </Link>
        </li>
        {last && (
          <li>
            <Link to={`/matchs?vue=resultats&equipe=${team.id}`} className={styles.row}>
              <span className={`${styles.mark} ${styles.noir} ${styles.score} num`}>
                {last.score_for}–{last.score_against}
              </span>
              <span className={styles.text}>
                <strong>
                  {RESULT[matchOutcome(last)!]} contre {last.opponent}
                </strong>
                <span>{formatShortDay(new Date(last.kickoff_at))}</span>
              </span>
              <ChevronRight size={20} aria-hidden="true" />
            </Link>
          </li>
        )}
        {row && (
          <li>
            <Link to={`/classements?equipe=${team.id}`} className={styles.row}>
              <span className={`${styles.mark} ${styles.ciel}`}>
                <Trophy size={22} aria-hidden="true" />
              </span>
              <span className={styles.text}>
                <strong>
                  {ordinal(row.rank)} avec {row.points} points
                </strong>
                <span>{table.competition}</span>
              </span>
              <ChevronRight size={20} aria-hidden="true" />
            </Link>
          </li>
        )}
      </ul>
    </section>
  )
}
