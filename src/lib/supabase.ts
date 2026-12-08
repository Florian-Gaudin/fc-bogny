import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { env } from '../config/env'
import type { Database } from './database.types'

/**
 * Client Supabase unique. `null` quand l'app est construite sans backend.
 * flowType « pkce » : le retour de connexion arrive en `?code=` (et non dans le `#`),
 * ce qui ne gêne pas le routage par hash.
 */
export const supabase: SupabaseClient<Database> | null = env.hasBackend
  ? createClient<Database>(env.supabaseUrl, env.supabaseKey, {
      auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null
