import { Fragment } from 'react'
import { MapPin, Navigation } from 'lucide-react'
import { TeamCrest } from '../../components/TeamCrest'
import { countdownLabel, formatClock, formatShortDay, formatTime } from '../../lib/dates'
import { googleMapsUrl, wazeUrl } from '../../lib/maps'
import { useNow } from '../../lib/useNow'
import { useClubIdentity } from '../club/api'
import { AddToCalendar } from './AddToCalendar'
import { matchSides } from './format'
import { venueLabel } from './venue'
import type { MatchWithTeam } from './api'
import styles from './MatchCard.module.css'

/** « Vivier/Nouvion/Lumes » : coupure possible après « / » ou « - », jamais au milieu d'un mot. */
function TeamName({ name }: { name: string }) {
  return name.split(/(?<=[/-])/).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {part}
    </Fragment>
  ))
}

/** Affiche du match : écusson contre écusson, heure en grand, accès et agenda. */
export function MatchCard({ match }: { match: MatchWithTeam }) {
  const club = useClubIdentity()
  const now = useNow()
  const kickoff = new Date(match.kickoff_at)
  const meeting = match.meeting_at ? new Date(match.meeting_at) : null
  const venue = venueLabel(match.venue_name, match.venue_address)
  const address = match.venue_address ?? match.venue_name
  const [home, away] = matchSides(match, club.shortName)
  const crest = (us: boolean, name: string) =>
    us ? <TeamCrest name={name} own /> : <TeamCrest name={name} src={match.opponent_logo} />

  return (
    <div className={styles.poster}>
      <div className={styles.meta}>
        <span className={styles.context}>
          {match.team && <strong className={styles.squad}>{match.team.name}</strong>}
          <span className={styles.competition}>{match.competition}</span>
          <span className="visually-hidden">{match.is_home ? ', à domicile' : ', à l’extérieur'}</span>
        </span>
        <span className={styles.countdown}>{countdownLabel(kickoff, now)}</span>
      </div>

      <div className={styles.face}>
        <div className={styles.side}>
          {crest(match.is_home, home)}
          <span className={match.is_home ? `${styles.team} ${styles.us}` : styles.team}><TeamName name={home} /></span>
        </div>
        <div className={styles.kick}>
          <span className={`${styles.time} num`} aria-label={`Coup d’envoi ${formatTime(kickoff)}`}>
            {formatClock(kickoff)}
          </span>
        </div>
        <div className={styles.side}>
          {crest(!match.is_home, away)}
          <span className={match.is_home ? styles.team : `${styles.team} ${styles.us}`}><TeamName name={away} /></span>
        </div>
      </div>

      <p className={styles.date}>
        <span className={styles.day}>{formatShortDay(kickoff)}</span>
        {meeting && <span className={styles.meeting}>RDV {formatTime(meeting)}</span>}
      </p>

      {venue && (
        <p className={styles.where}>
          <MapPin size={16} aria-hidden="true" /> {venue}
        </p>
      )}

      <div className={styles.actions}>
        {address && (
          <>
            <a
              className={`${styles.action} ${styles.go}`}
              href={googleMapsUrl(address)}
              target="_blank"
              rel="noreferrer"
              aria-label="Itinéraire avec Google Maps"
            >
              <MapPin size={20} aria-hidden="true" />
              Y aller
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
