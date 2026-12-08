import { createContext, useContext } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import type { Tables } from '../../lib/database.types'
import type { AppRole } from './roles'

export type Profile = Tables<'profiles'>

export interface AuthValue {
  /** Faux si l'app est construite sans Supabase. */
  available: boolean
  loading: boolean
  session: Session | null
  user: User | null
  profile: Profile | null
  role: AppRole | null
  isStaff: boolean
  isPresident: boolean
  /** Message si un lien de connexion reçu par e-mail n'a pas fonctionné. */
  linkError: string | null
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

export const AuthContext = createContext<AuthValue | null>(null)

export function useAuth(): AuthValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth doit être utilisé dans <AuthProvider>')
  return value
}

const REDIRECT_KEY = 'fcb:apres-connexion'

/** Mémorise la page à rouvrir après la connexion (le lien e-mail peut rouvrir l'app de zéro). */
export function rememberRedirect(path: string): void {
  try {
    localStorage.setItem(REDIRECT_KEY, path)
  } catch {
    // stockage indisponible (navigation privée) : on retombera sur l'accueil
  }
}

export function consumeRedirect(): string | null {
  try {
    const path = localStorage.getItem(REDIRECT_KEY)
    localStorage.removeItem(REDIRECT_KEY)
    return path
  } catch {
    return null
  }
}

/** N'accepte que des chemins internes (« /compte »), jamais une adresse externe. */
export function safeRedirect(path: string | null | undefined, fallback = '/'): string {
  if (!path || !path.startsWith('/') || path.startsWith('//')) return fallback
  return path
}
