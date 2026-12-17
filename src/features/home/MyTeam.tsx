import { useState } from 'react'
import { Link } from 'react-router'
import { Select } from '../../components/ui'
import { formatShortDay, formatTime } from '../../lib/dates'
import { useTeams } from '../admin/api'
import { ordinal } from '../fff/fff'
import { matchOutcome, useAllUpcomingMatches, usePastMatches } from '../matches/api'
import { clubRow, useStandings } from '../standings/api'
import { useManagedTeams } from '../tactics/clubApi'
import styles from './HomeRows.module.css'
import { PileCard } from './Pile'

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
      <PileCard id="my-team-title" tone="rouge" title="Mon équipe">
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
      </PileCard>
    )
  }

  const next = (upcoming.data ?? []).find((m) => m.team_id === team.id)
  const last = (past.data ?? []).find((m) => m.team_id === team.id && m.status === 'joue' && matchOutcome(m) !== null)
  const table = (standings.data ?? []).find((s) => s.team_id === team.id)
  const row = table && clubRow(table)

  return (
    <PileCard
      id="my-team-title"
      tone="rouge"
      title={`Mon équipe · ${team.name}`}
      action={
        <button type="button" onClick={() => setChoosing(true)}>
          Changer
        </button>
      }
    >
      <Link to={`/matchs?equipe=${team.id}`} className={styles.next}>
        {next ? (
          <>
            <span>
              {next.is_home ? 'Reçoit' : 'Va à'} {next.opponent}
            </span>
            <strong>{formatShortDay(new Date(next.kickoff_at))}</strong>
            <strong className="num">{formatTime(new Date(next.kickoff_at))}</strong>
          </>
        ) : (
          <>
            <span>Prochain match</span>
            <strong>Pas encore programmé</strong>
          </>
        )}
      </Link>
      {(last || row) && (
        <div className={styles.duo}>
          {last && (
            <Link to={`/matchs?vue=resultats&equipe=${team.id}`}>
              <strong className="num">
                {last.score_for}–{last.score_against}
              </strong>
              <span>
                {RESULT[matchOutcome(last)!]} contre {last.opponent}
              </span>
            </Link>
          )}
          {row && (
            <Link to={`/classements?equipe=${team.id}`}>
              <strong className="num">{ordinal(row.rank)}</strong>
              <span>{row.points} points</span>
            </Link>
          )}
        </div>
      )}
    </PileCard>
  )
}
