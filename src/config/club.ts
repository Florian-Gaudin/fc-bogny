/**
 * Valeurs par défaut du club.
 * Elles servent hors ligne et tant que la table `club_settings` n'a pas répondu ;
 * dès qu'elle répond, ses valeurs (modifiables par le président) prennent le dessus.
 */
export interface ClubIdentity {
  name: string
  shortName: string
  acronym: string
  foundedYear: number
  stadiumName: string
  stadiumAddress: string
  firstTeamName: string
  firstTeamCompetition: string
  colors: {
    primary: string
    secondary: string
    accent: string
  }
  logoUrl: string | null
  facebookUrl: string | null
  instagramUrl: string | null
}

export const CLUB_DEFAULTS: ClubIdentity = {
  name: 'FC Bogny-sur-Meuse',
  shortName: 'FC Bogny',
  acronym: 'FCB',
  foundedYear: 1906,
  stadiumName: 'Stade Pierre Malicet',
  stadiumAddress: 'Stade Pierre Malicet, 08120 Bogny-sur-Meuse',
  firstTeamName: 'Seniors A',
  firstTeamCompetition: 'R1 Grand-Est',
  colors: {
    primary: '#FD0100',
    secondary: '#00B7F0',
    accent: '#181818',
  },
  logoUrl: null,
  facebookUrl: null,
  instagramUrl: null,
}

/** Logos fournis, servis depuis public/ (préfixés par le chemin de base). */
export const CLUB_ASSETS = {
  /** Pleine définition (704 × 981) : affiche imprimée. */
  logo: `${import.meta.env.BASE_URL}logo-fc-bogny.png`,
  /** Version écran, légère (258 × 360) : jusqu'à 180 px de haut. */
  logoScreen: `${import.meta.env.BASE_URL}logo-fc-bogny-360.png`,
  crest: `${import.meta.env.BASE_URL}logo-fc-bogny-simple.svg`,
} as const
