/** Choix du vestiaire des idées : gardés en base, visibles des dirigeants une fois envoyés. */
import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { ideaById } from './ideas'

export interface Wishlist {
  profileId: string
  picks: string[]
  note: string
  sentAt: string | null
}

const readPicks = (x: unknown): string[] => (Array.isArray(x) ? x.filter((id): id is string => typeof id === 'string' && ideaById(id) !== undefined) : [])

/** Mon choix, et ceux déjà envoyés par les autres. */
export function useWishlists(enabled = true) {
  return useQuery({
    queryKey: ['wishlists'],
    enabled: enabled && Boolean(supabase),
    queryFn: async (): Promise<Wishlist[]> => {
      const { data, error } = await supabase!.from('idea_wishlists').select('profile_id, picks, note, sent_at')
      if (error) throw error
      return data.map((w) => ({ profileId: w.profile_id, picks: readPicks(w.picks), note: w.note, sentAt: w.sent_at }))
    },
  })
}

const DRAFT = 'fcb:onze'

/** Brouillon gardé sur l'appareil : sans compte, ou en attendant la connexion. */
export function readDraft(): Wishlist | null {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT) ?? 'null') as { picks?: unknown; note?: unknown } | null
    return d ? { profileId: '', picks: readPicks(d.picks), note: typeof d.note === 'string' ? d.note : '', sentAt: null } : null
  } catch {
    return null
  }
}

export function writeDraft(picks: string[], note: string): void {
  try {
    localStorage.setItem(DRAFT, JSON.stringify({ picks, note }))
  } catch {
    // navigation privée : le brouillon dure le temps de la visite
  }
}

export async function saveWishlist(profileId: string, picks: string[], note: string, send: boolean): Promise<void> {
  const { error } = await supabase!
    .from('idea_wishlists')
    .upsert({ profile_id: profileId, picks, note: note.trim().slice(0, 1000), ...(send ? { sent_at: new Date().toISOString() } : {}) })
  if (error) throw error
}
