/**
 * Bannière « Installe l'app » : à partir de la 2e visite (ou après une action utile),
 * jamais en plein écran, et en pause 30 jours quand on la ferme.
 */

export const BANNER_KEY = 'fcb:install-banner'
const SESSION_KEY = 'fcb:visit-counted'
export const BANNER_PAUSE_MS = 30 * 24 * 60 * 60 * 1000

export interface BannerState {
  visits: number
  /** Date (ms) de fermeture de la bannière. */
  dismissedAt: number | null
  /** Une action utile a été faite (réponse à une convocation, vote…). */
  useful: boolean
}

const EMPTY: BannerState = { visits: 0, dismissedAt: null, useful: false }

export function shouldShowBanner(s: BannerState, now: number): boolean {
  if (s.dismissedAt !== null && now - s.dismissedAt < BANNER_PAUSE_MS) return false
  return s.visits >= 2 || s.useful
}

export function readBanner(): BannerState {
  try {
    const raw = JSON.parse(localStorage.getItem(BANNER_KEY) ?? 'null') as Partial<BannerState> | null
    return {
      visits: Number(raw?.visits) || 0,
      dismissedAt: typeof raw?.dismissedAt === 'number' ? raw.dismissedAt : null,
      useful: raw?.useful === true,
    }
  } catch {
    return { ...EMPTY }
  }
}

function write(s: BannerState): BannerState {
  try {
    localStorage.setItem(BANNER_KEY, JSON.stringify(s))
  } catch {
    // Navigation privée : tant pis, la bannière ne s'affichera simplement pas
  }
  return s
}

/** Compte une visite par session de navigation. */
export function recordVisit(): BannerState {
  const s = readBanner()
  try {
    if (sessionStorage.getItem(SESSION_KEY)) return s
    sessionStorage.setItem(SESSION_KEY, '1')
  } catch {
    return s
  }
  return write({ ...s, visits: s.visits + 1 })
}

/** À appeler après une action utile (réponse à une convocation, vote…). */
export function markUsefulAction(): void {
  write({ ...readBanner(), useful: true })
}

export function dismissBanner(now = Date.now()): BannerState {
  return write({ ...readBanner(), dismissedAt: now })
}
