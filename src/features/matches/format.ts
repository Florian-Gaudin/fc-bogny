import { formatTime } from '../../lib/dates'
import { MATCH_DURATION_MS, type CalendarEvent } from './calendar'
import type { MatchWithTeam } from './api'
import { venueLabel } from './venue'

/** Équipes dans l'ordre officiel : l'équipe qui reçoit d'abord. */
export function matchSides(match: Pick<MatchWithTeam, 'is_home' | 'opponent'>, clubShortName: string): [string, string] {
  return match.is_home ? [clubShortName, match.opponent] : [match.opponent, clubShortName]
}

/** « FC Bogny – US Revin (Seniors A) » */
export function matchTitle(match: MatchWithTeam, clubShortName: string): string {
  const [home, away] = matchSides(match, clubShortName)
  return match.team ? `${home} – ${away} (${match.team.name})` : `${home} – ${away}`
}

export function matchToCalendarEvent(match: MatchWithTeam, clubShortName: string, appUrl: string): CalendarEvent {
  const start = new Date(match.kickoff_at)
  const description = [
    match.competition,
    match.meeting_at ? `Rendez-vous : ${formatTime(new Date(match.meeting_at))}` : null,
    `Coup d’envoi : ${formatTime(start)}`,
  ]
    .filter(Boolean)
    .join('\n')
  return {
    uid: `match-${match.id}@fc-bogny`,
    title: matchTitle(match, clubShortName),
    start,
    end: new Date(start.getTime() + MATCH_DURATION_MS),
    location: venueLabel(match.venue_name, match.venue_address),
    description,
    url: appUrl,
  }
}
