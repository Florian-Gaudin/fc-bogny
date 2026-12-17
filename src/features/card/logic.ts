import { seasonFor } from '../../lib/season'

export type CardStatus = 'valide' | 'a-valider' | 'a-renouveler'

/** Une carte est valide si un dirigeant a validé l'inscription pour la saison en cours. */
export function cardStatus(validSeason: string | null, now: Date): CardStatus {
  if (!validSeason) return 'a-valider'
  return validSeason === seasonFor(now) ? 'valide' : 'a-renouveler'
}

/** 7 → « 0007 » */
export function formatMemberNumber(n: number): string {
  return String(n).padStart(4, '0')
}
