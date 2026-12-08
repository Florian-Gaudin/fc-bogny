import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/authContext'
import { AUTO_SYNC_INTERVAL_MS, lastRun, runAutoSync } from './sync'

const LOCK_KEY = 'fcb:fff-auto-sync'
const LOCK_MS = 10 * 60 * 1000

/**
 * Quand un dirigeant ouvre l'app, met à jour en arrière-plan horaires, scores et classements
 * depuis la FFF si la dernière synchronisation date de plus de 6 heures.
 */
export function useAutoFffSync(): void {
  const { isStaff, session } = useAuth()
  const queryClient = useQueryClient()
  const userId = session?.user.id

  useEffect(() => {
    if (!isStaff || !userId || !navigator.onLine) return
    let cancelled = false

    async function run() {
      try {
        // Verrou par appareil : un seul lancement même avec plusieurs onglets ouverts
        if (Date.now() - Number(localStorage.getItem(LOCK_KEY) ?? 0) < LOCK_MS) return
        const last = await lastRun()
        if (last && Date.now() - new Date(last.ran_at).getTime() < AUTO_SYNC_INTERVAL_MS) return
        localStorage.setItem(LOCK_KEY, String(Date.now()))
        const result = await runAutoSync()
        if (!cancelled && result) {
          await queryClient.invalidateQueries({ queryKey: ['matches'] })
          await queryClient.invalidateQueries({ queryKey: ['standings'] })
          await queryClient.invalidateQueries({ queryKey: ['fff', 'lastRun'] })
        }
      } catch {
        // Erreur déjà notée dans le journal des synchronisations ; nouvel essai à la prochaine ouverture
      }
    }
    // Laisse d'abord l'app s'afficher
    const id = window.setTimeout(() => void run(), 3000)
    return () => {
      cancelled = true
      window.clearTimeout(id)
    }
  }, [isStaff, userId, queryClient])
}
