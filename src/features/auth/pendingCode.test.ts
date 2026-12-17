import { clearPendingCode, readPendingCode, secondsLeft, writePendingCode } from './pendingCode'

describe('code de connexion en attente', () => {
  const t0 = Date.parse('2026-12-24T20:00:00Z')
  afterEach(clearPendingCode)

  it('retrouve l’écran du code après un rechargement, pour la même adresse', () => {
    writePendingCode('a@exemple.fr', 60, t0)
    expect(readPendingCode(null, t0 + 30_000)?.email).toBe('a@exemple.fr')
    expect(readPendingCode(' A@Exemple.fr ', t0 + 30_000)?.email).toBe('a@exemple.fr')
    expect(readPendingCode('b@exemple.fr', t0 + 30_000)).toBeNull()
  })

  it('oublie un code trop ancien ou effacé', () => {
    writePendingCode('a@exemple.fr', 60, t0)
    expect(readPendingCode(null, t0 + 16 * 60_000)).toBeNull()
    clearPendingCode()
    expect(readPendingCode(null, t0)).toBeNull()
  })

  it('décompte les secondes sans passer sous zéro', () => {
    const { resendAt } = writePendingCode('a@exemple.fr', 42, t0)
    expect(secondsLeft(resendAt, new Date(t0))).toBe(42)
    expect(secondsLeft(resendAt, new Date(t0 + 10_000))).toBe(32)
    expect(secondsLeft(resendAt, new Date(t0 + 90_000))).toBe(0)
  })
})
