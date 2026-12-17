import { DEMOS } from './demoMap'
import { FEATURES, featuresFor } from './features'

const ids = (v: Parameters<typeof featuresFor>[0]) => featuresFor(v).map((f) => f.id)
const visitor = {
  signedIn: false,
  isStaff: false,
  isCoach: false,
  hasBuvette: false,
}

describe('La visite', () => {
  it('a une démo pour chaque fonctionnalité', () => {
    for (const f of FEATURES) expect(DEMOS[f.id], f.id).toBeDefined()
  })

  it('montre à chacun ce qu’il peut utiliser', () => {
    expect(ids(visitor)).not.toContain('taches')
    expect(ids(visitor)).not.toContain('buvette')
    expect(ids({ ...visitor, signedIn: true, hasBuvette: true })).toContain('buvette')
    expect(ids({ ...visitor, signedIn: true, isCoach: true })).toContain('effectifs')
    expect(ids({ ...visitor, signedIn: true, isCoach: true })).not.toContain('invitations')
    expect(ids({ signedIn: true, isStaff: true, isCoach: false, hasBuvette: true })).toHaveLength(FEATURES.length)
  })

  it('finit toujours par le vestiaire des idées', () => {
    expect(ids(visitor).at(-1)).toBe('vestiaire')
  })
})
