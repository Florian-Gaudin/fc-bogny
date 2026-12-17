import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { EmailOtpType, Session } from '@supabase/supabase-js'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { AuthContext, consumeRedirect, safeRedirect, type AuthValue, type Profile } from './authContext'
import { forgetBuvetteAccess } from '../buvette/access'
import { clearCachedCard } from '../card/cache'
import { isStaffRole } from './roles'

async function fetchProfile(userId: string): Promise<Profile | null> {
  if (!supabase) return null
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) throw error
  return data
}

/** Nettoie l'adresse après un retour de connexion (?token_hash=… ou ?code=…). */
function cleanAuthParams(): void {
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.hash}`)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<Session | null>(null)
  const [sessionLoading, setSessionLoading] = useState(Boolean(supabase))
  const [linkError, setLinkError] = useState<string | null>(null)

  useEffect(() => {
    const client = supabase
    if (!client) return
    let active = true

    const params = new URLSearchParams(window.location.search)
    const tokenHash = params.get('token_hash')
    const type = params.get('type') as EmailOtpType | null

    async function init(c: NonNullable<typeof supabase>) {
      if (tokenHash && type) {
        // Lien reçu par e-mail : fonctionne même s'il s'ouvre dans un autre navigateur
        const { error } = await c.auth.verifyOtp({ token_hash: tokenHash, type })
        cleanAuthParams()
        if (type === 'email_change') {
          window.location.hash = `#/compte?email=${error ? 'expire' : 'confirme'}`
        } else if (error) {
          setLinkError('Ce lien de connexion a expiré ou a déjà servi. Demande un nouveau code.')
          window.location.hash = '#/connexion'
        } else {
          window.location.hash = `#${safeRedirect(consumeRedirect(), '/')}`
        }
      } else if (/^#(message|error)=/.test(window.location.hash)) {
        // Retour d'un lien du modèle d'e-mail d'origine de Supabase
        window.location.hash = window.location.hash.startsWith('#error') ? '#/compte?email=expire' : '#/compte?email=confirme'
      } else if (params.has('code')) {
        // Flux PKCE : la session est déjà échangée par supabase-js
        cleanAuthParams()
        window.location.hash = `#${safeRedirect(consumeRedirect(), '/')}`
      }
      const { data } = await c.auth.getSession()
      if (active) {
        setSession(data.session)
        setSessionLoading(false)
      }
    }
    void init(client)

    const { data: sub } = client.auth.onAuthStateChange((_event, next) => {
      if (active) setSession(next)
    })
    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const userId = session?.user.id ?? null
  const profileQuery = useQuery({
    queryKey: ['profile', userId],
    queryFn: () => fetchProfile(userId as string),
    enabled: Boolean(userId),
    staleTime: 1000 * 60 * 5,
  })

  const signOut = useCallback(async () => {
    clearCachedCard()
    forgetBuvetteAccess()
    // « local » : par défaut, Supabase déconnecterait aussi les autres appareils du compte
    await supabase?.auth.signOut({ scope: 'local' })
    queryClient.removeQueries({ queryKey: ['profile'] })
    queryClient.removeQueries({ queryKey: ['admin'] })
    queryClient.removeQueries({ queryKey: ['members'] })
  }, [queryClient])

  const refreshProfile = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['profile'] })
  }, [queryClient])

  const value = useMemo<AuthValue>(() => {
    const profile = profileQuery.data ?? null
    // Compte suspendu : plus aucun droit (la base applique la même règle)
    const role = profile && !profile.disabled_at ? profile.role : null
    return {
      available: Boolean(supabase),
      loading: sessionLoading || (Boolean(userId) && profileQuery.isPending),
      session,
      user: session?.user ?? null,
      profile,
      role,
      isStaff: isStaffRole(role),
      isPresident: role === 'president',
      linkError,
      signOut,
      refreshProfile,
    }
  }, [profileQuery.data, profileQuery.isPending, sessionLoading, userId, session, linkError, signOut, refreshProfile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
