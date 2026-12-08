import { CalendarDays, Clock, MapPin, Navigation } from 'lucide-react'
import { countdownLabel, formatMatchDay, formatTime } from '../../lib/dates'
import { googleMapsUrl, wazeUrl } from '../../lib/maps'
import { useNow } from '../../lib/useNow'
import { useClubIdentity } from '../club/api'
import { AddToCalendar } from './AddToCalendar'
import { matchSides } from './format'
import { venueLabel } from './venue'
import type { MatchWithTeam } from './api'
import styles from './MatchCard.module.css'

export function MatchCard({ match }: { match: MatchWithTeam }) {
  const club = useClubIdentity()
  const now = useNow()
  const kickoff = new Date(match.kickoff_at)
  const meeting = match.meeting_at ? new Date(match.meeting_at) : null
  const venue = venueLabel(match.venue_name, match.venue_address)
  const address = match.venue_address ?? match.venue_name
  const [home, away] = matchSides(match, club.shortName)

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

      <p className={styles.countdown}>{countdownLabel(kickoff, now)}</p>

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

      <div className={styles.actions}>
        {address && (
          <>
            <a className={styles.action} href={googleMapsUrl(address)} target="_blank" rel="noreferrer" aria-label="Itinéraire avec Google Maps">
              <MapPin size={20} aria-hidden="true" />
              Maps
            </a>
            <a className={styles.action} href={wazeUrl(address)} target="_blank" rel="noreferrer" aria-label="Itinéraire avec Waze">
              <Navigation size={20} aria-hidden="true" />
              Waze
            </a>
          </>
        )}
        <AddToCalendar match={match} clubShortName={club.shortName} />
      </div>
    </div>
  )
}
