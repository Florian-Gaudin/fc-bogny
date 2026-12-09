import { BANNER_PAUSE_MS, dismissBanner, markUsefulAction, readBanner, recordVisit, shouldShowBanner } from './banner'

describe('bannière d’installation', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
  })

  it('apparaît à partir de la 2e visite', () => {
    const now = Date.now()
    expect(shouldShowBanner({ visits: 1, dismissedAt: null, useful: false }, now)).toBe(false)
    expect(shouldShowBanner({ visits: 2, dismissedAt: null, useful: false }, now)).toBe(true)
  })

  it('apparaît dès la 1re visite après une action utile', () => {
    expect(shouldShowBanner({ visits: 1, dismissedAt: null, useful: true }, Date.now())).toBe(true)
  })

  it('ne revient pas avant 30 jours une fois fermée', () => {
    const closed = Date.now()
    const s = { visits: 5, dismissedAt: closed, useful: false }
    expect(shouldShowBanner(s, closed + BANNER_PAUSE_MS - 1)).toBe(false)
    expect(shouldShowBanner(s, closed + BANNER_PAUSE_MS)).toBe(true)
  })

  it('compte une seule visite par session', () => {
    recordVisit()
    recordVisit()
    expect(readBanner().visits).toBe(1)
    sessionStorage.clear()
    recordVisit()
    expect(readBanner().visits).toBe(2)
  })

  it('mémorise la fermeture et l’action utile', () => {
    markUsefulAction()
    dismissBanner(1234)
    expect(readBanner()).toEqual({ visits: 0, dismissedAt: 1234, useful: true })
  })

  it('résiste à une valeur corrompue', () => {
    localStorage.setItem('fcb:install-banner', '{pas du json')
    expect(readBanner()).toEqual({ visits: 0, dismissedAt: null, useful: false })
  })
})
