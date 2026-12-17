/** Gestion des comptes (dirigeants). Chaque action est contrôlée en base. */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import type { Account } from './logic'

function client() {
  if (!supabase) throw new Error('Supabase non configuré')
  return supabase
}

export function useAccounts(enabled = true) {
  return useQuery({
    queryKey: ['admin', 'accounts'],
    enabled,
    staleTime: 30_000,
    queryFn: async (): Promise<Account[]> => {
      const [accounts, buvette] = await Promise.all([client().rpc('club_accounts'), client().from('profiles').select('id').eq('buvette_access', true)])
      if (accounts.error) throw accounts.error
      if (buvette.error) throw buvette.error
      const allowed = new Set(buvette.data.map((p) => p.id))
      return accounts.data.map((a) => ({ ...a, buvette_access: allowed.has(a.id) }))
    },
  })
}

/** À appeler après une action sur un compte. */
export function useRefreshAccounts() {
  const qc = useQueryClient()
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['admin'] }),
      qc.invalidateQueries({ queryKey: ['members'] }),
      qc.invalidateQueries({ queryKey: ['profile'] }),
    ])
}

export async function setAccountName(id: string, first: string, last: string): Promise<void> {
  const { error } = await client().rpc('set_account_name', { p_user: id, p_first: first, p_last: last })
  if (error) throw error
}

export async function setAccountDisabled(id: string, disabled: boolean): Promise<void> {
  const { error } = await client().rpc('set_account_disabled', { p_user: id, p_disabled: disabled })
  if (error) throw error
}

export async function setBuvetteAccess(id: string, allowed: boolean): Promise<void> {
  const { error } = await client().rpc('set_buvette_access', { p_user: id, p_allowed: allowed })
  if (error) throw error
}

export async function deleteAccount(id: string): Promise<void> {
  const { error } = await client().rpc('delete_account', { p_user: id })
  if (error) throw error
}

export async function renewCard(id: string): Promise<void> {
  const { error } = await client().rpc('renew_card_token', { p_user: id })
  if (error) throw error
}
