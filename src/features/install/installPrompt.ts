import { useSyncExternalStore } from 'react'

/** Événement Chrome / Edge / Samsung Internet qui permet d'installer l'app d'un clic. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

interface InstallState {
  /** Le navigateur propose l'installation directe. */
  canPrompt: boolean
  /** L'app vient d'être installée depuis cet onglet. */
  justInstalled: boolean
}

let deferred: BeforeInstallPromptEvent | null = null
let state: InstallState = { canPrompt: false, justInstalled: false }
const listeners = new Set<() => void>()

function set(next: Partial<InstallState>) {
  state = { ...state, ...next }
  listeners.forEach((l) => l())
}

/**
 * À appeler au démarrage, avant le premier affichage : l'événement arrive tôt
 * et n'est envoyé qu'une fois.
 */
export function listenForInstallPrompt(): void {
  window.addEventListener('beforeinstallprompt', (event) => {
    // On garde l'événement pour notre propre bouton « Installer l'app »
    event.preventDefault()
    deferred = event as BeforeInstallPromptEvent
    set({ canPrompt: true })
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    set({ canPrompt: false, justInstalled: true })
  })
}

/** Ouvre la fenêtre d'installation du navigateur. */
export async function promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferred) return 'unavailable'
  const event = deferred
  deferred = null
  set({ canPrompt: false })
  await event.prompt()
  const { outcome } = await event.userChoice
  if (outcome === 'accepted') set({ justInstalled: true })
  return outcome
}

export function useInstallPrompt(): InstallState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => state,
    () => state,
  )
}
