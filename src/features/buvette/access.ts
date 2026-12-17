import { useEffect } from 'react'
import { useAuth } from '../auth/authContext'

const KEY = 'fcb:acces-buvette'

function remembered(): boolean {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

/** À la déconnexion : le téléphone ne garde pas l'accès à la caisse. */
export function forgetBuvetteAccess(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // sans importance
  }
}

export type BuvetteAccess = 'oui' | 'non' | 'deconnecte' | 'attente'

/**
 * Droit d'utiliser la buvette : dirigeants, et bénévoles à qui l'accès a été donné.
 * L'accès vérifié une fois est retenu sur le téléphone : la caisse s'ouvre aussi sans réseau.
 */
export function useBuvetteAccess(): BuvetteAccess {
  const { available, loading, session, profile, isStaff } = useAuth()
  const known = profile !== null
  const allowed = isStaff || (profile?.buvette_access === true && !profile.disabled_at)

  useEffect(() => {
    if (!known) return
    try {
      if (allowed) localStorage.setItem(KEY, '1')
      else localStorage.removeItem(KEY)
    } catch {
      // navigation privée : il faudra du réseau à chaque ouverture
    }
  }, [known, allowed])

  if (!available) return 'oui'
  if (known) return allowed ? 'oui' : 'non'
  if (remembered()) return 'oui'
  if (loading) return 'attente'
  return session ? 'non' : 'deconnecte'
}
