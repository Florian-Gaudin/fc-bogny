import type { TablesInsert, Enums } from '../../lib/database.types'
import { parisDateTimeToDate, toParisInputs } from '../../lib/dates'
import { seasonFor } from '../../lib/season'
import type { MatchWithTeam } from '../matches/api'

export type MatchStatus = Enums<'match_status'>

export interface MatchFormValues {
  teamId: string
  isHome: boolean
  opponent: string
  date: string
  kickoff: string
  meeting: string
  competition: string
  /** Match à domicile ailleurs qu'au stade du club (terrain annexe, tournoi…). */
  customVenue: boolean
  venueName: string
  venueAddress: string
  status: MatchStatus
  scoreFor: string
  scoreAgainst: string
  scorers: string
}

export type MatchFormErrors = Partial<Record<keyof MatchFormValues, string>>

export const STATUS_LABELS: Record<MatchStatus, string> = {
  prevu: 'Prévu',
  joue: 'Joué',
  reporte: 'Reporté',
  annule: 'Annulé',
}

export function emptyMatchForm(teamId = '', competition = ''): MatchFormValues {
  return {
    teamId,
    isHome: true,
    opponent: '',
    date: '',
    kickoff: '15:00',
    meeting: '',
    competition,
    customVenue: false,
    venueName: '',
    venueAddress: '',
    status: 'prevu',
    scoreFor: '',
    scoreAgainst: '',
    scorers: '',
  }
}

export function matchToForm(match: MatchWithTeam, clubStadiumName: string): MatchFormValues {
  const kickoff = toParisInputs(new Date(match.kickoff_at))
  const meeting = match.meeting_at ? toParisInputs(new Date(match.meeting_at)).time : ''
  const customVenue = match.is_home && Boolean(match.venue_name) && match.venue_name !== clubStadiumName
  return {
    teamId: String(match.team_id),
    isHome: match.is_home,
    opponent: match.opponent,
    date: kickoff.date,
    kickoff: kickoff.time,
    meeting,
    competition: match.competition ?? '',
    customVenue,
    venueName: match.is_home && !customVenue ? '' : (match.venue_name ?? ''),
    venueAddress: match.is_home && !customVenue ? '' : (match.venue_address ?? ''),
    status: match.status,
    scoreFor: match.score_for?.toString() ?? '',
    scoreAgainst: match.score_against?.toString() ?? '',
    scorers: match.scorers ?? '',
  }
}

const SCORE = /^\d{1,2}$/

export function validateMatchForm(v: MatchFormValues): MatchFormErrors {
  const errors: MatchFormErrors = {}
  if (!v.teamId) errors.teamId = 'Choisis l’équipe.'
  if (!v.opponent.trim()) errors.opponent = 'Indique l’adversaire.'
  if (!v.date) errors.date = 'Indique la date.'
  if (!v.kickoff) errors.kickoff = 'Indique l’heure du coup d’envoi.'
  if (v.meeting && v.kickoff && v.meeting > v.kickoff) errors.meeting = 'Le rendez-vous doit être avant le coup d’envoi.'
  if ((v.customVenue || !v.isHome) && v.venueAddress.length > 200) errors.venueAddress = 'Adresse trop longue.'
  if (v.status === 'joue') {
    if (!SCORE.test(v.scoreFor)) errors.scoreFor = 'Score du club ?'
    if (!SCORE.test(v.scoreAgainst)) errors.scoreAgainst = 'Score adverse ?'
  }
  return errors
}

/** Valeurs du formulaire → ligne à enregistrer. Stade du club : laissé vide, la base le remplit. */
export function formToPayload(v: MatchFormValues): TablesInsert<'matches'> {
  const kickoffAt = parisDateTimeToDate(v.date, v.kickoff)
  const meetingAt = v.meeting ? parisDateTimeToDate(v.date, v.meeting) : null
  const useClubStadium = v.isHome && !v.customVenue
  const played = v.status === 'joue'
  return {
    team_id: Number(v.teamId),
    opponent: v.opponent.trim(),
    is_home: v.isHome,
    kickoff_at: kickoffAt.toISOString(),
    meeting_at: meetingAt?.toISOString() ?? null,
    competition: v.competition.trim() || null,
    venue_name: useClubStadium ? null : v.venueName.trim() || null,
    venue_address: useClubStadium ? null : v.venueAddress.trim() || null,
    status: v.status,
    score_for: played ? Number(v.scoreFor) : null,
    score_against: played ? Number(v.scoreAgainst) : null,
    scorers: played ? v.scorers.trim() || null : null,
    season: seasonFor(kickoffAt),
  }
}
