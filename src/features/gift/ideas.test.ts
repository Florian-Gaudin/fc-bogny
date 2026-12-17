import { DEMOS } from './demoMap'
import { IDEAS, ROLES, picksText, swapPicks } from './ideas'

describe('vestiaire des idées', () => {
  it('a 24 idées distinctes, chacune avec sa démo et un nom qui tient sous un pion', () => {
    expect(IDEAS).toHaveLength(24)
    expect(new Set(IDEAS.map((i) => i.id)).size).toBe(24)
    for (const idea of IDEAS) {
      expect(DEMOS[idea.id], idea.id).toBeDefined()
      expect(idea.short.length).toBeLessThanOrEqual(15)
    }
    for (const role of ROLES) expect(IDEAS.filter((i) => i.roles.includes(role)).length).toBeGreaterThanOrEqual(3)
  })

  it('échange deux idées, entre le terrain et le banc', () => {
    expect(swapPicks(['a', 'b', 'c'], 0, 2)).toEqual(['c', 'b', 'a'])
    expect(swapPicks(['a', 'b'], 0, 5)).toEqual(['a', 'b'])
  })

  it('prépare le message à envoyer, dans l’ordre', () => {
    const text = picksText([...IDEAS.map((i) => i.id)].slice(0, 12), 'Et un chant de supporters !')
    expect(text).toContain('1. Les convocations')
    expect(text).toContain('Sur le banc : Homme du match, Pronostics')
    expect(text).toContain('Et un chant de supporters !')
  })
})
