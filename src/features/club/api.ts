import { useQuery } from '@tanstack/react-query'
import { CLUB_DEFAULTS, type ClubIdentity } from '../../config/club'
import { isHex, themeVariables, type ClubColors } from '../../lib/color'
import { supabase } from '../../lib/supabase'
import type { Tables, TablesUpdate } from '../../lib/database.types'

export const LOGO_BUCKET = 'club'
const CACHE_KEY = 'fcb:club-identity'

export function toClubIdentity(row: Tables<'club_settings'>, logoUrl: string | null): ClubIdentity {
  return {
    name: row.name,
    shortName: row.short_name,
    acronym: row.acronym,
    foundedYear: row.founded_year,
    stadiumName: row.stadium_name,
    stadiumAddress: row.stadium_address,
    firstTeamName: row.first_team_name,
    firstTeamCompetition: row.first_team_competition,
    colors: { primary: row.primary_color, secondary: row.secondary_color, accent: row.accent_color },
    logoUrl,
    facebookUrl: row.facebook_url,
    instagramUrl: row.instagram_url,
  }
}

export function logoPublicUrl(path: string | null): string | null {
  if (!path || !supabase) return null
  return supabase.storage.from(LOGO_BUCKET).getPublicUrl(path).data.publicUrl
}

/* ---------- Copie locale : l'identité (logo, couleurs) reste affichée hors ligne ---------- */

export function readCachedIdentity(): ClubIdentity | null {
  try {
    const raw = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as ClubIdentity | null
    if (!raw || typeof raw.name !== 'string' || !raw.colors) return null
    const { primary, secondary, accent } = raw.colors
    if (![primary, secondary, accent].every((c) => typeof c === 'string' && isHex(c))) return null
    return { ...CLUB_DEFAULTS, ...raw }
  } catch {
    return null
  }
}

function writeCachedIdentity(identity: ClubIdentity) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(identity))
  } catch {
    // Stockage plein ou navigation privée : l'app reprendra les valeurs par défaut hors ligne
  }
}

async function fetchClubIdentity(): Promise<ClubIdentity> {
  if (!supabase) return CLUB_DEFAULTS
  const { data, error } = await supabase.from('club_settings').select('*').eq('id', 1).maybeSingle()
  if (error) throw error
  if (!data) return CLUB_DEFAULTS
  const identity = toClubIdentity(data, logoPublicUrl(data.logo_path))
  writeCachedIdentity(identity)
  return identity
}

/**
 * Identité du club. Affiche immédiatement la dernière version connue (ou les valeurs
 * par défaut), puis celle de la base dès qu'elle arrive.
 */
export function useClubIdentity(): ClubIdentity {
  const { data } = useQuery({
    queryKey: ['club-settings'],
    queryFn: fetchClubIdentity,
    staleTime: 1000 * 60 * 60,
    placeholderData: () => readCachedIdentity() ?? CLUB_DEFAULTS,
  })
  return data ?? CLUB_DEFAULTS
}

/** Ligne complète des réglages (page Réglages). */
export async function fetchClubSettings(): Promise<Tables<'club_settings'> | null> {
  if (!supabase) return null
  const { data, error } = await supabase.from('club_settings').select('*').eq('id', 1).maybeSingle()
  if (error) throw error
  return data
}

export async function updateClubSettings(patch: TablesUpdate<'club_settings'>): Promise<void> {
  if (!supabase) throw new Error('Supabase non configuré')
  const { data, error } = await supabase.from('club_settings').update(patch).eq('id', 1).select('id')
  if (error) throw error
  // RLS : sans droit, la mise à jour ne touche aucune ligne (sans erreur)
  if (!data?.length) throw new Error('Seul le président peut modifier les réglages du club.')
}

/** Envoie un nouveau logo, l'enregistre, puis supprime l'ancien fichier. */
export async function replaceLogo(file: Blob, previousPath: string | null): Promise<string> {
  if (!supabase) throw new Error('Supabase non configuré')
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/jpeg' ? 'jpg' : 'webp'
  const path = `logo/${Date.now()}.${ext}`
  const { error } = await supabase.storage.from(LOGO_BUCKET).upload(path, file, { contentType: file.type, cacheControl: '31536000', upsert: false })
  if (error) throw error
  try {
    await updateClubSettings({ logo_path: path })
  } catch (err) {
    await supabase.storage.from(LOGO_BUCKET).remove([path])
    throw err
  }
  if (previousPath) await supabase.storage.from(LOGO_BUCKET).remove([previousPath])
  return path
}

/** Revient au logo d'origine (celui fourni avec l'app). */
export async function resetLogo(previousPath: string | null): Promise<void> {
  await updateClubSettings({ logo_path: null })
  if (previousPath && supabase) await supabase.storage.from(LOGO_BUCKET).remove([previousPath])
}

/* ---------- Thème ---------- */

const DEFAULT_THEME_COLOR = '#181818'

/** Applique les couleurs du club à toute l'app (variables CSS de theme.css). */
export function applyClubTheme(colors: ClubColors | null | undefined): void {
  const root = document.documentElement
  const vars = colors ? themeVariables(colors) : null
  for (const name of ['--club-red', '--club-red-strong', '--club-red-deep', '--club-sky', '--club-ink']) {
    if (vars?.[name]) root.style.setProperty(name, vars[name])
    else root.style.removeProperty(name)
  }
  // Barre d'état du téléphone : couleur des bandeaux sombres
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', vars?.['--club-ink'] ?? DEFAULT_THEME_COLOR)
}
