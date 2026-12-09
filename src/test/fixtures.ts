import type { MatchWithTeam } from '../features/matches/api'

/** Match d'exemple pour les tests (samedi 12 décembre 2026, 15 h 00 à Paris). */
export const sampleMatch: MatchWithTeam = {
  id: 12,
  team_id: 1,
  team: { id: 1, name: 'Seniors A' },
  season: '2026-2027',
  competition: 'R1 Grand-Est',
  opponent: 'US Revin',
  opponent_logo: null,
  is_home: true,
  meeting_at: '2026-12-12T12:45:00Z',
  kickoff_at: '2026-12-12T14:00:00Z',
  venue_name: 'Stade Pierre Malicet',
  venue_address: 'Stade Pierre Malicet, 08120 Bogny-sur-Meuse',
  status: 'prevu',
  score_for: null,
  score_against: null,
  scorers: null,
  created_by: null,
  fff_ma_no: null,
  fff_synced_at: null,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
}
