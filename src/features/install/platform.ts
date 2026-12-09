/**
 * Quel appareil, quel navigateur, et donc quelle façon d'installer l'app.
 * Logique pure (testée) : l'agent utilisateur et les capacités sont passés en paramètres.
 */

export type InstallMode =
  /** L'app tourne déjà en plein écran (installée). */
  | 'installed'
  /** iPhone / iPad dans Safari : Partager → Sur l'écran d'accueil. */
  | 'ios-safari'
  /** iPhone / iPad dans un autre navigateur (Chrome, Firefox…) : ouvrir dans Safari. */
  | 'ios-other'
  /** Navigateur intégré d'un réseau social (Facebook, Instagram…) : ouvrir dans le vrai navigateur. */
  | 'in-app'
  /** Android dans Chrome, Samsung Internet, Edge… : bouton direct, ou menu ⋮. */
  | 'android'
  /** Ordinateur : bouton si le navigateur le permet, sinon QR code vers le téléphone. */
  | 'desktop'

export interface PlatformInput {
  userAgent: string
  /** navigator.maxTouchPoints : l'iPad se présente comme un Mac, mais tactile. */
  maxTouchPoints?: number
  /** display-mode: standalone, ou navigator.standalone sur iOS. */
  standalone?: boolean
}

export interface Platform {
  mode: InstallMode
  os: 'ios' | 'android' | 'desktop'
  /** Nom du réseau social dont le navigateur intégré est utilisé. */
  inAppName: string | null
}

const IN_APP: [RegExp, string][] = [
  [/FBAN|FBAV|FB_IAB|FBIOS/i, 'Facebook'],
  [/Messenger|FBMS|Orca-Android/i, 'Messenger'],
  [/Instagram/i, 'Instagram'],
  [/WhatsApp/i, 'WhatsApp'],
  [/Snapchat/i, 'Snapchat'],
  [/musical_ly|TikTok|BytedanceWebview/i, 'TikTok'],
  [/LinkedInApp/i, 'LinkedIn'],
  [/Line\//i, 'Line'],
]

export function inAppBrowser(userAgent: string): string | null {
  // Messenger s'annonce aussi comme Facebook : on le teste d'abord
  const ordered = [IN_APP[1]!, IN_APP[0]!, ...IN_APP.slice(2)]
  return ordered.find(([re]) => re.test(userAgent))?.[1] ?? null
}

export function detectPlatform({ userAgent, maxTouchPoints = 0, standalone = false }: PlatformInput): Platform {
  const ipadAsMac = /Macintosh/.test(userAgent) && maxTouchPoints > 1
  const os = /iPhone|iPad|iPod/.test(userAgent) || ipadAsMac ? 'ios' : /Android/i.test(userAgent) ? 'android' : 'desktop'
  const inAppName = inAppBrowser(userAgent)
  if (standalone) return { mode: 'installed', os, inAppName }
  if (inAppName && os !== 'desktop') return { mode: 'in-app', os, inAppName }
  if (os === 'ios') {
    // Autres navigateurs iOS : Chrome (CriOS), Firefox (FxiOS), Edge (EdgiOS), Opera, appli Google (GSA)
    const otherBrowser = /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|DuckDuckGo|YaBrowser/i.test(userAgent)
    return { mode: otherBrowser ? 'ios-other' : 'ios-safari', os, inAppName }
  }
  return { mode: os === 'android' ? 'android' : 'desktop', os, inAppName }
}

/** L'app est-elle ouverte en plein écran (déjà installée) ? */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false
  const nav = window.navigator as Navigator & { standalone?: boolean }
  return nav.standalone === true || (window.matchMedia?.('(display-mode: standalone)').matches ?? false)
}

export function currentPlatform(): Platform {
  return detectPlatform({
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    standalone: isStandalone(),
  })
}
