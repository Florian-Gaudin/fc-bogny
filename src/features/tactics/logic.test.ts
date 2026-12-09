import {
  FORMATIONS,
  addToBench,
  applyFormation,
  assignPlayer,
  clampPosition,
  createLineup,
  duplicateLineup,
  formationSlots,
  moveSlot,
  parsePlayerLines,
  playersOnPitch,
  pruneLineup,
  shortName,
  sortLineups,
  sortPlayers,
  toggleCaptain,
} from './logic'

describe('formations', () => {
  it('donne le bon nombre de places pour chaque formation', () => {
    for (const f of FORMATIONS[11]) expect(formationSlots(f)).toHaveLength(11)
    for (const f of FORMATIONS[8]) expect(formationSlots(f)).toHaveLength(8)
    expect(playersOnPitch('4-3-3')).toBe(11)
  })

  it('place le gardien devant notre but et les attaquants en haut', () => {
    const slots = formationSlots('4-3-3')
    expect(slots[0]).toMatchObject({ role: 'GB', x: 50 })
    expect(slots.slice(1, 5).map((s) => s.role)).toEqual(['DG', 'DC', 'DC', 'DD'])
    expect(slots.slice(-3).map((s) => s.role)).toEqual(['AG', 'BU', 'AD'])
    expect(Math.min(...slots.map((s) => s.y))).toBeLessThan(30)
  })

  it('distingue milieux défensifs et offensifs en 4-2-3-1', () => {
    expect(formationSlots('4-2-3-1').slice(5).map((s) => s.role)).toEqual(['MDC', 'MDC', 'MOG', 'MOC', 'MOD', 'BU'])
  })

  it('refuse une formation farfelue', () => {
    expect(() => formationSlots('9')).toThrow()
    expect(() => formationSlots('4-a-2')).toThrow()
  })
})

describe('compo', () => {
  const base = () => createLineup('squad', 11)

  it('place un joueur, puis échange deux joueurs', () => {
    let l = assignPlayer(base(), 0, 'gardien')
    l = assignPlayer(l, 1, 'arriere')
    l = assignPlayer(l, 0, 'arriere')
    expect(l.slots[0]!.playerId).toBe('arriere')
    expect(l.slots[1]!.playerId).toBe('gardien')
  })

  it('un remplaçant qui entre envoie le titulaire sur le banc', () => {
    let l = assignPlayer(base(), 5, 'titulaire')
    l = addToBench(l, 'remplacant')
    l = assignPlayer(l, 5, 'remplacant')
    expect(l.slots[5]!.playerId).toBe('remplacant')
    expect(l.bench).toEqual(['titulaire'])
  })

  it('envoyer un titulaire sur le banc libère sa place', () => {
    const l = addToBench(assignPlayer(base(), 3, 'x'), 'x')
    expect(l.slots[3]!.playerId).toBeNull()
    expect(l.bench).toEqual(['x'])
  })

  it('change de formation en gardant les joueurs dans l’ordre', () => {
    let l = assignPlayer(base(), 0, 'gb')
    l = assignPlayer(l, 10, 'buteur')
    const changed = applyFormation(l, '3-5-2')
    expect(changed.slots[0]!.playerId).toBe('gb')
    expect(changed.slots[10]!.playerId).toBe('buteur')
    expect(changed.slots[1]!.role).toBe('DC')
  })

  it('passe à 8 : les joueurs en trop vont sur le banc', () => {
    let l = base()
    for (let i = 0; i < 11; i++) l = assignPlayer(l, i, `j${i}`)
    const eight = applyFormation(l, '3-3-1', 8)
    expect(eight.slots).toHaveLength(8)
    expect(eight.bench).toEqual(['j8', 'j9', 'j10'])
  })

  it('garde les pions dans le terrain', () => {
    expect(clampPosition(-20, 140)).toEqual({ x: 4, y: 97 })
    expect(moveSlot(base(), 0, 33.333, 50).slots[0]).toMatchObject({ x: 33.3, y: 50 })
  })

  it('désigne et retire le capitaine', () => {
    const l = toggleCaptain(base(), 'c')
    expect(l.captainId).toBe('c')
    expect(toggleCaptain(l, 'c').captainId).toBeNull()
  })

  it('oublie les joueurs supprimés de l’effectif', () => {
    let l = assignPlayer(base(), 0, 'parti')
    l = toggleCaptain(addToBench(l, 'reste'), 'parti')
    const pruned = pruneLineup(l, { id: 's', name: 'A', players: [{ id: 'reste', name: 'R', number: 2 }], updatedAt: 0 })
    expect(pruned.slots[0]!.playerId).toBeNull()
    expect(pruned.bench).toEqual(['reste'])
    expect(pruned.captainId).toBeNull()
  })
})

describe('effectif', () => {
  it('lit une liste collée, numéro avant ou après le nom', () => {
    expect(parsePlayerLines('10 Dupont\nMartin 9\n  Léo   Bernard \n\n1. Petit')).toEqual([
      { number: 10, name: 'Dupont' },
      { number: 9, name: 'Martin' },
      { number: null, name: 'Léo Bernard' },
      { number: 1, name: 'Petit' },
    ])
  })

  it('trie par numéro puis par nom', () => {
    const sorted = sortPlayers([
      { id: 'a', name: 'Zoé', number: null },
      { id: 'b', name: 'Paul', number: 9 },
      { id: 'c', name: 'Adam', number: 1 },
    ])
    expect(sorted.map((p) => p.name)).toEqual(['Adam', 'Paul', 'Zoé'])
  })

  it('raccourcit les noms longs sous les pions', () => {
    expect(shortName('Dupont')).toBe('Dupont')
    expect(shortName('Jean-Baptiste Dupont')).toBe('J. Dupont')
  })
})

describe('liste des compos', () => {
  it('met les favorites en tête, puis les plus récentes', () => {
    const list = sortLineups([
      { id: 'a', favorite: false, updatedAt: 3 },
      { id: 'b', favorite: true, updatedAt: 1 },
      { id: 'c', favorite: false, updatedAt: 5 },
    ])
    expect(list.map((l) => l.id)).toEqual(['b', 'c', 'a'])
  })

  it('duplique une compo pour le match suivant', () => {
    const source = {
      ...toggleCaptain(addToBench(assignPlayer(createLineup('s1'), 0, 'p1'), 'p2'), 'p1'),
      matchLabel: 'Bogny – Revin',
      notes: 'Marquage individuel',
      favorite: true,
    }
    const copy = duplicateLineup(source, 'Compo du sam. 14 déc.')
    expect(copy.id).not.toBe(source.id)
    expect(copy.name).toBe('Compo du sam. 14 déc.')
    expect(copy.slots[0]?.playerId).toBe('p1')
    expect(copy.bench).toEqual(['p2'])
    expect(copy.captainId).toBe('p1')
    expect(copy.notes).toBe('Marquage individuel')
    expect(copy.matchLabel).toBe('')
    expect(copy.favorite).toBe(false)
    // La copie ne partage rien avec l'original
    copy.slots[0]!.playerId = null
    copy.bench.push('p3')
    expect(source.slots[0]?.playerId).toBe('p1')
    expect(source.bench).toEqual(['p2'])
  })
})
