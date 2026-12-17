import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { loadImage } from '../club/logoImage'

const SIDE = 256

export const photoKey = (userId: string | null | undefined) => ['profile', 'photo', userId ?? null]

/** Photo du compte (vignette enregistrée en base), ou null. */
export function useProfilePhoto(userId: string | null | undefined) {
  return useQuery({
    queryKey: photoKey(userId),
    enabled: Boolean(supabase && userId),
    staleTime: 1000 * 60 * 30,
    queryFn: async (): Promise<string | null> => {
      const { data, error } = await supabase!.from('profile_photos').select('image').eq('profile_id', userId!).maybeSingle()
      if (error) throw error
      return data?.image ?? null
    },
  })
}

/** Photos des membres, pour les dirigeants (mêmes droits que la liste des comptes). */
export function useMemberPhotos() {
  return useQuery({
    queryKey: ['admin', 'member-photos'],
    staleTime: 1000 * 60 * 10,
    queryFn: async (): Promise<Map<string, string>> => {
      const { data, error } = await supabase!.from('profile_photos').select('profile_id, image')
      if (error) throw error
      return new Map(data.map((p) => [p.profile_id, p.image]))
    },
  })
}

/** Recadre au centre et réduit : la photo d'origine (et sa position GPS) ne quitte pas le téléphone. */
export async function preparePhoto(file: File): Promise<string> {
  const img = await loadImage(file)
  const side = Math.min(img.naturalWidth, img.naturalHeight)
  const canvas = document.createElement('canvas')
  canvas.width = SIDE
  canvas.height = SIDE
  const ctx = canvas.getContext('2d')
  if (!ctx || side === 0) throw new Error('Image illisible')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, SIDE, SIDE)
  ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, SIDE, SIDE)
  return canvas.toDataURL('image/jpeg', 0.85)
}

export async function saveProfilePhoto(userId: string, image: string): Promise<void> {
  const { error } = await supabase!.from('profile_photos').upsert({ profile_id: userId, image })
  if (error) throw error
}

export async function deleteProfilePhoto(userId: string): Promise<void> {
  const { error } = await supabase!.from('profile_photos').delete().eq('profile_id', userId)
  if (error) throw error
}
