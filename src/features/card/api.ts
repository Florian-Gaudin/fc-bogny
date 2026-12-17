import { useQuery } from '@tanstack/react-query'
import { seasonFor } from '../../lib/season'
import { supabase } from '../../lib/supabase'
import { writeCachedCard, type MyCard } from './cache'

function client() {
  if (!supabase) throw new Error('Supabase non configuré')
  return supabase
}

async function fetchMyCard(userId: string): Promise<MyCard> {
  const [card, profile, photo] = await Promise.all([
    client().from('member_cards').select('member_number, token, valid_season').eq('profile_id', userId).single(),
    client().from('profiles').select('first_name, last_name, role').eq('id', userId).single(),
    client().from('profile_photos').select('image').eq('profile_id', userId).maybeSingle(),
  ])
  if (card.error) throw card.error
  if (profile.error) throw profile.error
  if (photo.error) throw photo.error
  const mine: MyCard = {
    userId,
    firstName: profile.data.first_name,
    lastName: profile.data.last_name,
    role: profile.data.role,
    memberNumber: card.data.member_number,
    token: card.data.token,
    validSeason: card.data.valid_season,
    photo: photo.data?.image ?? null,
  }
  writeCachedCard(mine)
  return mine
}

export function useMyCard(userId: string | null) {
  return useQuery({ queryKey: ['profile', 'card', userId], enabled: Boolean(supabase && userId), queryFn: () => fetchMyCard(userId!) })
}

/* ---------- Dirigeants ---------- */

export function useVerifiedCard(token: string, enabled: boolean) {
  return useQuery({
    queryKey: ['admin', 'verify-card', token],
    enabled,
    staleTime: 0,
    queryFn: async () => {
      const { data, error } = await client().rpc('verify_member_card', { p_token: token })
      if (error) throw error
      return data[0] ?? null
    },
  })
}

export function useMemberCards() {
  return useQuery({
    queryKey: ['admin', 'member-cards'],
    queryFn: async () => {
      const { data, error } = await client().from('member_cards').select('profile_id, member_number, valid_season')
      if (error) throw error
      return new Map(data.map((c) => [c.profile_id, c]))
    },
  })
}

/** Valide l'inscription pour la saison en cours, ou retire la validation. */
export async function setCardValid(by: { profileId: string } | { token: string }, valid: boolean): Promise<void> {
  const change = client()
    .from('member_cards')
    .update({ valid_season: valid ? seasonFor(new Date()) : null })
  const { data, error } = await ('token' in by ? change.eq('token', by.token) : change.eq('profile_id', by.profileId)).select('profile_id')
  if (error) throw error
  // Aucune ligne touchée : les règles de la base ont refusé
  if (data.length === 0) throw new Error('permission denied')
}
