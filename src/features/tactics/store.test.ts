import { createStore, set } from 'idb-keyval'
import { createLineup } from './logic'
import { loadLineups, loadSquads, putLineup, putSquad, removeSquad, setLocalFavorite } from './store'

describe('enregistrement sur l’appareil', () => {
  it('garde effectifs et compos, et supprime les compos d’un effectif supprimé', async () => {
    await putSquad({ id: 's1', name: 'Seniors A', players: [{ id: 'p1', name: 'Dupont', number: 9 }], updatedAt: 0 })
    await putSquad({ id: 's2', name: 'U15', players: [], updatedAt: 0 })
    await putLineup({ ...createLineup('s1'), name: 'Samedi' })
    await putLineup({ ...createLineup('s2'), name: 'Jeunes' })

    expect((await loadSquads()).map((s) => s.name)).toEqual(['Seniors A', 'U15'])
    expect(await loadLineups()).toHaveLength(2)

    await removeSquad('s2')
    expect((await loadSquads()).map((s) => s.name)).toEqual(['Seniors A'])
    expect((await loadLineups()).map((l) => l.name)).toEqual(['Samedi'])
  })

  it('garde le favori quand la compo et le favori s’enregistrent en même temps', async () => {
    const lineup = { ...createLineup('s1'), name: 'Dimanche' }
    await putLineup(lineup)
    await Promise.all([putLineup({ ...lineup, notes: 'Pressing haut', favorite: true }), setLocalFavorite(lineup.id, true)])
    const saved = (await loadLineups()).find((l) => l.id === lineup.id)
    expect(saved?.favorite).toBe(true)
    expect(saved?.notes).toBe('Pressing haut')
  })

  it('ignore les données abîmées au lieu de planter', async () => {
    await set('tactics:squads', [{ id: 'ok', name: 'A', players: [{ id: 'p', name: 'X', number: 'dix' }, 42] }, 'n’importe quoi'], createStore('fc-bogny', 'local'))
    expect(await loadSquads()).toEqual([{ id: 'ok', name: 'A', players: [{ id: 'p', name: 'X', number: null }], updatedAt: 0 }])
  })
})
