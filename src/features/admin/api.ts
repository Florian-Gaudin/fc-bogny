import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import type { Tables, TablesInsert, TablesUpdate } from '../../lib/database.types'
import type { MatchWithTeam } from '../matches/api'

function client() {
  if (!supabase) throw new Error('Supabase non configuré')
  return supabase
}

/* ---------- Équipes ---------- */

export type Team = Tables<'teams'>

export async function fetchTeams(): Promise<Team[]> {
  const { data, error } = await client().from('teams').select('*').order('sort_order').order('name')
  if (error) throw error
  return data
}

export function useTeams() {
  return useQuery({ queryKey: ['teams'], queryFn: fetchTeams, staleTime: 1000 * 60 * 10 })
}

export async function saveTeam(values: TablesInsert<'teams'>, id?: number): Promise<void> {
  const query = id ? client().from('teams').update(values).eq('id', id) : client().from('teams').insert(values)
  const { error } = await query
  if (error) throw error
}

export async function deleteTeam(id: number): Promise<void> {
  const { error } = await client().from('teams').delete().eq('id', id)
  if (error) throw error
}

/** Échange la position de deux équipes dans la liste. */
export async function swapTeams(a: Team, b: Team): Promise<void> {
  const first = await client().from('teams').update({ sort_order: b.sort_order }).eq('id', a.id)
  if (first.error) throw first.error
  const second = await client().from('teams').update({ sort_order: a.sort_order }).eq('id', b.id)
  if (second.error) throw second.error
}

/* ---------- Matchs ---------- */

export async function fetchAllMatches(): Promise<MatchWithTeam[]> {
  const { data, error } = await client()
    .from('matches')
    .select('*, team:teams(id, name)')
    .order('kickoff_at', { ascending: true })
    .limit(1000)
  if (error) throw error
  return data
}

export function useAllMatches() {
  return useQuery({ queryKey: ['matches', 'all'], queryFn: fetchAllMatches })
}

export async function fetchMatch(id: number): Promise<MatchWithTeam | null> {
  const { data, error } = await client().from('matches').select('*, team:teams(id, name)').eq('id', id).maybeSingle()
  if (error) throw error
  return data
}

export async function saveMatch(values: TablesInsert<'matches'>, id?: number): Promise<number> {
  if (id) {
    const update: TablesUpdate<'matches'> = values
    const { error } = await client().from('matches').update(update).eq('id', id)
    if (error) throw error
    return id
  }
  const { data, error } = await client().from('matches').insert(values).select('id').single()
  if (error) throw error
  return data.id
}

export async function insertMatches(rows: TablesInsert<'matches'>[]): Promise<number> {
  if (rows.length === 0) return 0
  const { error, count } = await client().from('matches').insert(rows, { count: 'exact' })
  if (error) throw error
  return count ?? rows.length
}

export async function deleteMatch(id: number): Promise<void> {
  const { error } = await client().from('matches').delete().eq('id', id)
  if (error) throw error
}

/* ---------- Membres et invitations ---------- */

export type Invitation = Tables<'invitations'>
export type Member = {
  id: string
  email: string
  first_name: string | null
  last_name: string | null
  role: Tables<'profiles'>['role']
  created_at: string
  last_sign_in_at: string | null
}

export function useMembers() {
  return useQuery({
    queryKey: ['admin', 'members'],
    queryFn: async (): Promise<Member[]> => {
      const { data, error } = await client().rpc('club_members')
      if (error) throw error
      return data
    },
  })
}

/** Changement de rôle contrôlé en base (dirigeant : supporter, joueur, coach ; président : tous). */
export async function updateMemberRole(id: string, role: Member['role']): Promise<void> {
  const { error } = await client().rpc('set_member_role', { p_user: id, p_role: role })
  if (error) throw error
}

/* ---------- Équipes confiées aux coachs ---------- */

export type TeamCoach = { team_id: number; profile_id: string }

export function useTeamCoaches() {
  return useQuery({
    queryKey: ['admin', 'team-coaches'],
    queryFn: async (): Promise<TeamCoach[]> => {
      const { data, error } = await client().from('team_coaches').select('team_id, profile_id')
      if (error) throw error
      return data
    },
  })
}

export async function setTeamCoach(teamId: number, profileId: string, assigned: boolean): Promise<void> {
  const { error } = assigned
    ? await client().from('team_coaches').insert({ team_id: teamId, profile_id: profileId })
    : await client().from('team_coaches').delete().eq('team_id', teamId).eq('profile_id', profileId)
  if (error) throw error
}

export function useInvitations() {
  return useQuery({
    queryKey: ['admin', 'invitations'],
    queryFn: async (): Promise<Invitation[]> => {
      const { data, error } = await client().from('invitations').select('*').order('created_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export async function createInvitation(values: TablesInsert<'invitations'>): Promise<Invitation> {
  const { data, error } = await client().from('invitations').insert(values).select('*').single()
  if (error) throw error
  return data
}

export async function revokeInvitation(id: string): Promise<void> {
  const { error } = await client().from('invitations').update({ revoked_at: new Date().toISOString() }).eq('id', id)
  if (error) throw error
}

export function isInvitationActive(inv: Invitation, now = new Date()): boolean {
  return (
    !inv.revoked_at && new Date(inv.expires_at) > now && (inv.max_uses === null || inv.use_count < inv.max_uses)
  )
}
