import { useQuery } from '@tanstack/react-query'
import { CLUB_DEFAULTS, type ClubIdentity } from '../../config/club'
import { supabase } from '../../lib/supabase'
import type { Tables } from '../../lib/database.types'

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

async function fetchClubIdentity(): Promise<ClubIdentity> {
  if (!supabase) return CLUB_DEFAULTS
  const { data, error } = await supabase.from('club_settings').select('*').eq('id', 1).maybeSingle()
  if (error) throw error
  if (!data) return CLUB_DEFAULTS
  const logoUrl = data.logo_path ? supabase.storage.from('club').getPublicUrl(data.logo_path).data.publicUrl : null
  return toClubIdentity(data, logoUrl)
}

/**
 * Identité du club. Affiche immédiatement les valeurs par défaut (aucun écran vide),
 * puis celles de la base dès qu'elles arrivent.
 */
export function useClubIdentity(): ClubIdentity {
  const { data } = useQuery({
    queryKey: ['club-settings'],
    queryFn: fetchClubIdentity,
    staleTime: 1000 * 60 * 60,
    placeholderData: CLUB_DEFAULTS,
  })
  return data ?? CLUB_DEFAULTS
}
