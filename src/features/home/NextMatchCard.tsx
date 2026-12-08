import { CalendarDays, Clock, MapPin, Navigation, RefreshCw } from 'lucide-react'
import { countdownLabel, formatMatchDay, formatTime } from '../../lib/dates'
import { friendlyError } from '../../lib/errors'
import { googleMapsUrl, wazeUrl } from '../../lib/maps'
import { useNow } from '../../lib/useNow'
import { useClubIdentity } from '../club/api'
import { useNextMatch, type MatchWithTeam } from '../matches/api'
import { venueLabel } from '../matches/venue'
import styles from './NextMatchCard.module.css'

export function NextMatchCard() {
  const { data: match, isPending, isError, error, refetch, isRefetching } = useNextMatch()

  return (
    <section className={styles.card} aria-labelledby="next-match-title">
      <h2 id="next-match-title" className={styles.title}>Prochain match</h2>
      {isPending ? (
        <div className={styles.skeleton} aria-busy="true" aria-label="Chargement du prochain match" />
      ) : isError ? (
        <div className={styles.state} role="alert">
          <p>{friendlyError(error)}</p>
          <button type="button" className={styles.retry} onClick={() => void refetch()} disabled={isRefetching}>
            <RefreshCw size={18} aria-hidden="true" />
            Réessayer
          </button>
        </div>
      ) : match ? (
        <MatchDetails match={match} />
      ) : (
        <p className={styles.state}>Aucun match programmé pour le moment.</p>
      )}
    </section>
  )
}

function MatchDetails({ match }: { match: MatchWithTeam }) {
  const club = useClubIdentity()
  const now = useNow()
  const kickoff = new Date(match.kickoff_at)
  const meeting = match.meeting_at ? new Date(match.meeting_at) : null
  const venue = venueLabel(match.venue_name, match.venue_address)
  const address = match.venue_address ?? match.venue_name

  const home = match.is_home ? club.shortName : match.opponent
  const away = match.is_home ? match.opponent : club.shortName

  return (
    <div className={styles.details}>
      <div className={styles.meta}>
        {match.team && <span className={styles.badge}>{match.team.name}</span>}
        <span className={styles.badgeSoft}>{match.is_home ? 'Domicile' : 'Extérieur'}</span>
        {match.competition && <span className={styles.competition}>{match.competition}</span>}
      </div>

      <p className={styles.teams}>
        <span className={styles.team}>
          {home} <span className={styles.vs} aria-label="contre">–</span>
        </span>{' '}
        <span className={styles.team}>{away}</span>
      </p>

      <p className={styles.countdown} aria-live="polite">{countdownLabel(kickoff, now)}</p>

      <ul className={styles.facts}>
        <li>
          <CalendarDays size={18} aria-hidden="true" />
          <span className={styles.capitalize}>{formatMatchDay(kickoff)}</span>
        </li>
        <li>
          <Clock size={18} aria-hidden="true" />
          <span>
            Coup d’envoi {formatTime(kickoff)}
            {meeting && <> · rendez-vous {formatTime(meeting)}</>}
          </span>
        </li>
        {venue && (
          <li>
            <MapPin size={18} aria-hidden="true" />
            <span>{venue}</span>
          </li>
        )}
      </ul>

      {address && (
        <div className={styles.actions}>
          <a className={styles.action} href={googleMapsUrl(address)} target="_blank" rel="noreferrer">
            <MapPin size={18} aria-hidden="true" />
            Google Maps
          </a>
          <a className={styles.action} href={wazeUrl(address)} target="_blank" rel="noreferrer">
            <Navigation size={18} aria-hidden="true" />
            Waze
          </a>
        </div>
      )}
    </div>
  )
}
