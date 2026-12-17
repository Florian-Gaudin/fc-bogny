/** Fiches des membres. Les droits (dirigeants : toutes ; coach : ses équipes) sont contrôlés en base. */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { Json } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../auth/authContext'
import type { ImportRow } from './importMembers'
import type { FieldPosition, Guardian, Kind, Member } from './logic'

function client() {
  if (!supabase) throw new Error('Supabase non configuré')
  return supabase
}

const COLUMNS =
  'id, first_name, last_name, kind, birth_year, shirt_number, field_position, phone, email, photo_consent, photo_consent_on, active, profile_id, created_at, ' +
  'member_teams(team:teams(id, name, sort_order)), member_guardians(name, phone, email, sort_order)'

interface MemberRow {
  id: string
  first_name: string
  last_name: string
  kind: string
  birth_year: number | null
  shirt_number: number | null
  field_position: string | null
  phone: string | null
  email: string | null
  photo_consent: boolean | null
  photo_consent_on: string | null
  active: boolean
  profile_id: string | null
  created_at: string
  member_teams: { team: { id: number; name: string; sort_order: number } | null }[]
  member_guardians: { name: string; phone: string | null; email: string | null; sort_order: number }[]
}

function toMember(r: MemberRow): Member {
  return {
    id: r.id,
    firstName: r.first_name,
    lastName: r.last_name,
    kind: r.kind as Kind,
    birthYear: r.birth_year,
    shirtNumber: r.shirt_number,
    fieldPosition: r.field_position as FieldPosition | null,
    phone: r.phone,
    email: r.email,
    photoConsent: r.photo_consent,
    photoConsentOn: r.photo_consent_on,
    active: r.active,
    profileId: r.profile_id,
    createdAt: r.created_at,
    teams: r.member_teams
      .map((t) => t.team)
      .filter((t) => t !== null)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((t) => ({ id: t.id, name: t.name })),
    guardians: [...r.member_guardians].sort((a, b) => a.sort_order - b.sort_order).map((g) => ({ name: g.name, phone: g.phone, email: g.email })),
  }
}

const PAGE = 1000

export async function fetchMembers(): Promise<Member[]> {
  const all: Member[] = []
  // La base renvoie 1000 lignes au plus par appel
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await client().from('members').select(COLUMNS).order('id').range(from, from + PAGE - 1).returns<MemberRow[]>()
    if (error) throw error
    all.push(...data.map(toMember))
    if (data.length < PAGE) return all
  }
}

export function useMembers() {
  const { isStaff, role } = useAuth()
  return useQuery({ queryKey: ['members'], queryFn: fetchMembers, enabled: isStaff || role === 'coach', staleTime: 60_000 })
}

/** Valeurs du formulaire ; une clé absente reste inchangée en base. */
export interface MemberValues {
  first_name?: string
  last_name?: string
  kind?: Kind
  birth_year?: number | null
  shirt_number?: number | null
  field_position?: FieldPosition | null
  phone?: string | null
  email?: string | null
  photo_consent?: boolean | null
  active?: boolean
}

export async function saveMember(id: string | null, values: MemberValues, teams?: number[], guardians?: Guardian[]): Promise<string> {
  const { data, error } = await client().rpc('save_member', {
    p_id: id,
    p_data: values as unknown as Json,
    ...(teams ? { p_teams: teams } : {}),
    ...(guardians ? { p_guardians: guardians as unknown as Json } : {}),
  })
  if (error) throw error
  return data
}

export async function deleteMember(id: string): Promise<void> {
  const { data, error } = await client().from('members').delete().eq('id', id).select('id')
  if (error) throw error
  if (data.length === 0) throw new Error('permission denied')
}

export async function importRows(rows: ImportRow[]): Promise<number> {
  const payload = rows.map((r) => ({ id: r.existing?.id ?? null, data: r.data, teams: r.teams, guardians: r.guardians }))
  const { data, error } = await client().rpc('import_members', { p_rows: payload as unknown as Json })
  if (error) throw error
  return data
}

export async function linkAccount(memberId: string, profileId: string | null): Promise<void> {
  const { error } = await client().rpc('link_member_account', { p_member: memberId, p_profile: profileId })
  if (error) throw error
}

/** À appeler après une modification : fiches, comptes et effectifs des compos. */
export function useRefreshMembers() {
  const qc = useQueryClient()
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['members'] }),
      qc.invalidateQueries({ queryKey: ['admin', 'accounts'] }),
      qc.invalidateQueries({ queryKey: ['tactics', 'club'] }),
    ])
}
