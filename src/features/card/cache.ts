/** Copie de la carte sur le téléphone : elle s'affiche même sans réseau, à l'entrée du stade. */
import type { AppRole } from '../auth/roles'

const KEY = 'fcb:carte'

export interface MyCard {
  userId: string
  firstName: string | null
  lastName: string | null
  role: AppRole
  memberNumber: number
  token: string
  validSeason: string | null
  photo: string | null
}

export function readCachedCard(): MyCard | null {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) ?? 'null') as MyCard | null
    return c && typeof c.userId === 'string' && typeof c.token === 'string' && typeof c.memberNumber === 'number' ? c : null
  } catch {
    return null
  }
}

export function writeCachedCard(card: MyCard): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(card))
  } catch {
    // Stockage plein ou navigation privée : la carte demandera du réseau
  }
}

/** À la déconnexion : la carte ne reste pas sur un téléphone partagé. */
export function clearCachedCard(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // sans importance
  }
}
