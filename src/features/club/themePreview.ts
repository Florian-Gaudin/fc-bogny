import { useSyncExternalStore } from 'react'
import type { ClubColors } from '../../lib/color'

/** Couleurs en cours d'essai sur la page Réglages (aperçu en direct, avant enregistrement). */
let preview: ClubColors | null = null
const listeners = new Set<() => void>()

export function setThemePreview(colors: ClubColors | null): void {
  preview = colors
  listeners.forEach((l) => l())
}

export function useThemePreview(): ClubColors | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => preview,
    () => preview,
  )
}
