import { CLUB_ASSETS } from '../config/club'
import { useClubIdentity } from '../features/club/api'

interface ClubLogoProps {
  /** Hauteur affichée en pixels. */
  height: number
  className?: string
  /** Texte alternatif ; vide si le logo est décoratif (nom du club écrit à côté). */
  alt?: string
}

/** En dessous de ce seuil, le footballeur dessiné devient illisible : on passe à l'écusson simplifié. */
const SIMPLE_CREST_MAX_HEIGHT = 64
/** Jusqu'à cette hauteur, la version écran (360 px, nette en ×2) suffit. */
const SCREEN_LOGO_MAX_HEIGHT = 180

export function ClubLogo({ height, className, alt }: ClubLogoProps) {
  const club = useClubIdentity()
  const useCrest = height < SIMPLE_CREST_MAX_HEIGHT && !club.logoUrl
  const src = club.logoUrl ?? (useCrest ? CLUB_ASSETS.crest : height <= SCREEN_LOGO_MAX_HEIGHT ? CLUB_ASSETS.logoScreen : CLUB_ASSETS.logo)
  // Ratio d'origine : PNG 704 × 981, écusson simplifié 100 × 120
  const ratio = useCrest ? 100 / 120 : 704 / 981
  return (
    <img
      src={src}
      alt={alt ?? `Logo du ${club.name}`}
      height={height}
      width={Math.round(height * ratio)}
      className={className}
      // La hauteur vient de l'attribut `height` : une classe CSS peut la surcharger
      style={{ width: 'auto' }}
      decoding="async"
    />
  )
}
