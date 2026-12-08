import { friendlyError } from './errors'

describe('friendlyError', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('signale l’absence de réseau en priorité', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    expect(friendlyError(new Error('whatever'))).toMatch(/Pas de connexion/)
  })

  it('traduit une erreur réseau', () => {
    expect(friendlyError(new TypeError('Failed to fetch'))).toMatch(/serveur ne répond pas/)
  })

  it('traduit un refus d’accès', () => {
    expect(friendlyError(new Error('new row violates row-level security policy'))).toMatch(/pas accès/)
  })

  it('a un message par défaut', () => {
    expect(friendlyError('???')).toMatch(/Un souci est survenu/)
  })
})
