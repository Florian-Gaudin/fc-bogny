/**
 * Code de connexion demandé récemment : l'écran de saisie revient si la page se recharge
 * (fréquent sur téléphone quand on va chercher le code dans l'app de messagerie).
 */
const KEY = 'fcb:code-demande'
const KEEP_MS = 15 * 60_000

export interface PendingCode {
  email: string
  sentAt: number
  /** Moment à partir duquel un nouveau code peut être demandé. */
  resendAt: number
}

/** Le code en attente, sauf s'il est ancien ou demandé pour une autre adresse que `email`. */
export function readPendingCode(email?: string | null, now = Date.now()): PendingCode | null {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? 'null') as PendingCode | null
    if (!p || typeof p.email !== 'string' || typeof p.sentAt !== 'number' || typeof p.resendAt !== 'number') return null
    if (now - p.sentAt > KEEP_MS) return null
    if (email && email.trim().toLowerCase() !== p.email) return null
    return p
  } catch {
    return null
  }
}

export function writePendingCode(email: string, waitSeconds: number, now = Date.now()): PendingCode {
  const pending = { email, sentAt: now, resendAt: now + waitSeconds * 1000 }
  try {
    localStorage.setItem(KEY, JSON.stringify(pending))
  } catch {
    // navigation privée : l'écran de saisie ne survivra pas à un rechargement
  }
  return pending
}

export function clearPendingCode(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // sans importance
  }
}

/** Secondes restantes, recalculées sur l'heure réelle : justes même si le téléphone s'est mis en veille. */
export function secondsLeft(resendAt: number, now: Date): number {
  return Math.max(0, Math.ceil((resendAt - now.getTime()) / 1000))
}
