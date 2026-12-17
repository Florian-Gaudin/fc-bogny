/** Actualités : lecture publique ; écriture et images réservées aux dirigeants (contrôlé en base). */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { Tables, TablesInsert } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../auth/authContext'
import { loadImage } from '../club/logoImage'
import { sortNews, type Category, type News } from './logic'

const BUCKET = 'news'
/** Image fournie avec l'app (exemples) : « app:exemples/loto.jpg ». */
const APP_PREFIX = 'app:'

function client() {
  if (!supabase) throw new Error('Supabase non configuré')
  return supabase
}

export function newsImageUrl(path: string): string {
  if (path.startsWith(APP_PREFIX)) return `${import.meta.env.BASE_URL}${path.slice(APP_PREFIX.length)}`
  return client().storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}

function toNews(r: Tables<'news'>): News {
  return {
    id: r.id,
    title: r.title,
    category: r.category as Category,
    body: r.body,
    coverPath: r.cover_path,
    coverAlt: r.cover_alt,
    photos: r.photos,
    eventAt: r.event_at,
    eventPlace: r.event_place,
    status: r.status as News['status'],
    publishedAt: r.published_at,
    pinned: r.pinned,
    imageConsent: r.image_consent,
    isExample: r.is_example,
  }
}

/** Actus visibles par le compte : publiées, et les exemples pour les dirigeants. */
export function useNews() {
  const { isStaff } = useAuth()
  return useQuery({
    queryKey: ['news', isStaff],
    enabled: Boolean(supabase),
    staleTime: 1000 * 60 * 5,
    queryFn: async (): Promise<News[]> => {
      const now = new Date()
      const { data, error } = await client().from('news').select('*').eq('status', 'publie').lte('published_at', now.toISOString()).order('published_at', { ascending: false }).limit(100)
      if (error) throw error
      return sortNews(data.map(toNews), now)
    },
  })
}

/** Toutes les actus, brouillons compris (dirigeants). */
export function useAllNews(enabled = true) {
  return useQuery({
    queryKey: ['news', 'admin'],
    enabled,
    queryFn: async (): Promise<News[]> => {
      const { data, error } = await client().from('news').select('*').order('created_at', { ascending: false }).limit(300)
      if (error) throw error
      return data.map(toNews)
    },
  })
}

export function useNewsItem(id: string) {
  const { isStaff } = useAuth()
  return useQuery({
    queryKey: ['news', 'item', id, isStaff],
    enabled: Boolean(supabase) && id !== '',
    queryFn: async (): Promise<News | null> => {
      const { data, error } = await client().from('news').select('*').eq('id', id).maybeSingle()
      if (error) throw error
      return data ? toNews(data) : null
    },
  })
}

export async function saveNews(id: string | null, values: Omit<News, 'id' | 'isExample'> & { isExample?: boolean }): Promise<string> {
  const row: TablesInsert<'news'> = {
    title: values.title.trim(),
    category: values.category,
    body: values.body.trim(),
    cover_path: values.coverPath,
    cover_alt: values.coverAlt?.trim() || null,
    photos: values.photos,
    event_at: values.eventAt,
    event_place: values.eventPlace?.trim() || null,
    status: values.status,
    published_at: values.publishedAt,
    pinned: values.pinned,
    image_consent: values.imageConsent,
    ...(values.isExample === undefined ? {} : { is_example: values.isExample }),
  }
  const query = id ? client().from('news').update(row).eq('id', id) : client().from('news').insert(row)
  const { data, error } = await query.select('id').single()
  if (error) throw error
  return data.id
}

const stored = (paths: (string | null)[]) => paths.filter((p): p is string => p !== null && !p.startsWith(APP_PREFIX))

export async function removeImages(paths: (string | null)[]): Promise<void> {
  const own = stored(paths)
  if (own.length > 0) await client().storage.from(BUCKET).remove(own)
}

export async function deleteNews(n: News): Promise<void> {
  const { error } = await client().from('news').delete().eq('id', n.id)
  if (error) throw error
  await removeImages([n.coverPath, ...n.photos])
}

const MAX_SIDE = 1600

/** Réduit la photo avant l'envoi ; la position GPS et les autres données cachées sont retirées au passage. */
export async function uploadImage(file: File): Promise<string> {
  const img = await loadImage(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.naturalWidth * scale)
  canvas.height = Math.round(img.naturalHeight * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Image illisible')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.84))
  if (!blob) throw new Error('Image illisible')
  const path = `${new Date().getFullYear()}/${crypto.randomUUID()}.jpg`
  const { error } = await client().storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' })
  if (error) throw error
  return path
}

export function useRefreshNews() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: ['news'] })
}
