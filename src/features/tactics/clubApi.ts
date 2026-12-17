/**
 * Compos du club (partagées) : un coach gère celles des équipes qui lui sont confiées,
 * les dirigeants et le président voient tout. Les droits sont contrôlés en base (RLS).
 */
import { useQuery } from '@tanstack/react-query'
import type { Json, Tables } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../auth/authContext'
import { isStaffRole } from '../auth/roles'
import { FORMATIONS, sortLineups, type Format, type Lineup, type Player, type Slot, type Squad } from './logic'
import { saveMember } from '../members/api'
import { splitName } from '../members/logic'
import { asSlot } from './store'

export interface ManagedTeam {
  id: number
  name: string
  format: Format
}

function client() {
  if (!supabase) throw new Error('Supabase non configuré')
  return supabase
}

/** Le compte peut-il gérer des compos du club ? (coach, dirigeant, président) */
export function useClubTactics(): { enabled: boolean; isStaff: boolean; userId: string | null } {
  const { role, user } = useAuth()
  return { enabled: role === 'coach' || isStaffRole(role), isStaff: isStaffRole(role), userId: user?.id ?? null }
}

const asFormat = (f: string | number): Format => (String(f) === '8' ? 8 : 11)

/** Équipes dont le compte gère les compos : toutes pour les dirigeants, les siennes pour un coach. */
export function useManagedTeams() {
  const { enabled, isStaff, userId } = useClubTactics()
  return useQuery({
    queryKey: ['tactics', 'club', 'teams', isStaff, userId],
    enabled,
    queryFn: async (): Promise<ManagedTeam[]> => {
      if (isStaff) {
        const { data, error } = await client().from('teams').select('id, name, format').order('sort_order').order('name')
        if (error) throw error
        return data.map((t) => ({ id: t.id, name: t.name, format: asFormat(t.format) }))
      }
      const { data, error } = await client()
        .from('team_coaches')
        .select('team:teams(id, name, format, sort_order)')
        .eq('profile_id', userId ?? '')
      if (error) throw error
      return data
        .map((r) => r.team)
        .filter((t): t is NonNullable<typeof t> => t !== null)
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((t) => ({ id: t.id, name: t.name, format: asFormat(t.format) }))
    },
  })
}

type LineupRow = Tables<'lineups'>

/** Avec les favoris du compte (la base ne renvoie que les siens). */
const LINEUP_COLUMNS = 'id, team_id, name, format, formation, slots, bench, captain_id, match_label, notes, updated_at, favorites:lineup_favorites(profile_id)'

type LineupFields = Pick<
  LineupRow,
  'id' | 'team_id' | 'name' | 'format' | 'formation' | 'slots' | 'bench' | 'captain_id' | 'match_label' | 'notes' | 'updated_at'
> & { favorites?: unknown[] | null }

export function rowToLineup(row: LineupFields): Lineup {
  const format = asFormat(row.format)
  return {
    id: row.id,
    name: row.name,
    squadId: String(row.team_id),
    format,
    formation: FORMATIONS[format].includes(row.formation) ? row.formation : FORMATIONS[format][0]!,
    slots: (Array.isArray(row.slots) ? row.slots : []).map(asSlot).filter((s): s is Slot => s !== null),
    bench: (Array.isArray(row.bench) ? row.bench : []).filter((id): id is string => typeof id === 'string'),
    captainId: row.captain_id,
    matchLabel: row.match_label,
    notes: row.notes,
    favorite: (row.favorites?.length ?? 0) > 0,
    updatedAt: Date.parse(row.updated_at) || 0,
  }
}

function lineupToRow(l: Lineup) {
  return {
    team_id: Number(l.squadId),
    name: l.name.trim().slice(0, 60) || 'Compo',
    format: l.format,
    formation: l.formation,
    slots: l.slots as unknown as NonNullable<Json>,
    bench: l.bench as unknown as NonNullable<Json>,
    captain_id: l.captainId,
    match_label: l.matchLabel.slice(0, 80),
    notes: l.notes.slice(0, 2000),
  }
}

export function useClubLineups() {
  const { enabled } = useClubTactics()
  return useQuery({
    queryKey: ['tactics', 'club', 'lineups'],
    enabled,
    queryFn: async (): Promise<(Lineup & { teamName: string })[]> => {
      const { data, error } = await client()
        .from('lineups')
        .select(`${LINEUP_COLUMNS}, team:teams(name)`)
        .order('updated_at', { ascending: false })
      if (error) throw error
      return sortLineups(data.map((row) => ({ ...rowToLineup(row), teamName: row.team?.name ?? '' })))
    },
  })
}

export async function createClubLineup(lineup: Lineup): Promise<string> {
  const { data, error } = await client().from('lineups').insert(lineupToRow(lineup)).select('id').single()
  if (error) throw error
  return data.id
}

export async function saveClubLineup(lineup: Lineup): Promise<void> {
  const { error } = await client().from('lineups').update(lineupToRow(lineup)).eq('id', lineup.id)
  if (error) throw error
}

export async function deleteClubLineup(id: string): Promise<void> {
  const { error } = await client().from('lineups').delete().eq('id', id)
  if (error) throw error
}

export async function fetchClubLineup(id: string): Promise<Lineup | null> {
  const { data, error } = await client().from('lineups').select(LINEUP_COLUMNS).eq('id', id).maybeSingle()
  if (error) throw error
  return data ? rowToLineup(data) : null
}

/** Favori propre au compte connecté. */
export async function setClubFavorite(lineupId: string, favorite: boolean): Promise<void> {
  const { error } = favorite
    ? await client().from('lineup_favorites').upsert({ lineup_id: lineupId }, { ignoreDuplicates: true })
    : await client().from('lineup_favorites').delete().eq('lineup_id', lineupId)
  if (error) throw error
}

/** Joueurs d'une équipe, d'après leurs fiches (page Effectifs). */
export async function fetchRoster(team: ManagedTeam): Promise<Squad> {
  const { data, error } = await client()
    .from('members')
    .select('id, first_name, last_name, shirt_number, member_teams!inner(team_id)')
    .eq('member_teams.team_id', team.id)
    .eq('kind', 'joueur')
    .eq('active', true)
  if (error) throw error
  const players = data.map((m): Player => ({ id: m.id, name: [m.first_name, m.last_name].filter(Boolean).join(' ').slice(0, 40), number: m.shirt_number }))
  return { id: String(team.id), name: team.name, players, updatedAt: 0 }
}

/** Joueur ajouté depuis une compo : crée sa fiche dans l'équipe. */
export async function addRosterPlayer(teamId: number, player: Player): Promise<void> {
  const { first, last } = splitName(player.name)
  await saveMember(player.id, { first_name: first, last_name: last, shirt_number: player.number }, [teamId])
}
