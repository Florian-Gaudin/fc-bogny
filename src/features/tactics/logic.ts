/**
 * Tableau tactique : effectif, formations et compos. Logique pure, testée.
 * Positions en % du terrain : x de 0 (gauche) à 100 (droite), y de 0 (but adverse) à 100 (notre but).
 */

export type Format = 11 | 8

export interface Player {
  id: string
  name: string
  /** Numéro de maillot (facultatif). */
  number: number | null
}

export interface Squad {
  id: string
  /** « Seniors A », « U15 »… */
  name: string
  players: Player[]
  updatedAt: number
}

export interface Slot {
  x: number
  y: number
  /** Poste affiché quand la place est vide : GB, DC, MC… */
  role: string
  playerId: string | null
}

export interface Lineup {
  id: string
  name: string
  squadId: string
  format: Format
  formation: string
  slots: Slot[]
  bench: string[]
  captainId: string | null
  /** Match lié (titre de l'image exportée), libre. */
  matchLabel: string
  /** Consignes, remarques (jamais sur l'image exportée). */
  notes: string
  /** Compo mise en avant, en tête de liste. */
  favorite: boolean
  updatedAt: number
}

/* ---------- Formations ---------- */

export const FORMATIONS: Record<Format, string[]> = {
  11: ['4-4-2', '4-3-3', '4-2-3-1', '4-5-1', '3-5-2', '3-4-3', '5-3-2', '4-1-4-1'],
  8: ['3-3-1', '2-3-2', '3-2-2', '2-4-1'],
}

const DEFENSE_Y = 74
const ATTACK_Y = 20
const GOALKEEPER_Y = 91

function lineRoles(count: number, kind: 'def' | 'mid' | 'dmid' | 'amid' | 'att'): string[] {
  const sides = (left: string, centre: string, right: string) =>
    Array.from({ length: count }, (_, i) => (count >= 3 && i === 0 ? left : count >= 3 && i === count - 1 ? right : centre))
  switch (kind) {
    case 'def':
      return count >= 4 ? sides('DG', 'DC', 'DD') : Array(count).fill('DC')
    case 'dmid':
      return Array(count).fill('MDC')
    case 'amid':
      return count >= 3 ? sides('MOG', 'MOC', 'MOD') : Array(count).fill('MOC')
    case 'mid':
      return count >= 4 ? sides('MG', 'MC', 'MD') : Array(count).fill('MC')
    case 'att':
      return count === 1 ? ['BU'] : count >= 3 ? sides('AG', 'BU', 'AD') : Array(count).fill('BU')
  }
}

/** Places d'une formation : gardien + lignes de joueurs, de la défense à l'attaque. */
export function formationSlots(formation: string): Omit<Slot, 'playerId'>[] {
  const lines = formation.split('-').map(Number)
  if (lines.length < 2 || lines.some((n) => !Number.isInteger(n) || n < 1 || n > 6)) throw new Error(`Formation inconnue : ${formation}`)
  const slots: Omit<Slot, 'playerId'>[] = [{ x: 50, y: GOALKEEPER_Y, role: 'GB' }]
  lines.forEach((count, li) => {
    const y = DEFENSE_Y - ((DEFENSE_Y - ATTACK_Y) * li) / (lines.length - 1)
    const kind =
      li === 0 ? 'def' : li === lines.length - 1 ? 'att' : lines.length === 4 ? (li === 1 ? 'dmid' : 'amid') : 'mid'
    const roles = lineRoles(count, kind)
    // Plus la ligne est fournie, plus elle s'étale
    const spread = count === 1 ? 0 : Math.min(76, 22 * (count - 1))
    for (let i = 0; i < count; i++) {
      const x = count === 1 ? 50 : 50 - spread / 2 + (spread * i) / (count - 1)
      slots.push({ x: round(x), y: round(y), role: roles[i]! })
    }
  })
  return slots
}

export function playersOnPitch(formation: string): number {
  return formation.split('-').reduce((sum, n) => sum + Number(n), 1)
}

function round(n: number): number {
  return Math.round(n * 10) / 10
}

export function clampPosition(x: number, y: number): { x: number; y: number } {
  return { x: round(Math.min(96, Math.max(4, x))), y: round(Math.min(97, Math.max(3, y))) }
}

/* ---------- Compos ---------- */

export function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function createLineup(squadId: string, format: Format = 11, name = 'Nouvelle compo'): Lineup {
  const formation = FORMATIONS[format][0]!
  return {
    id: newId(),
    name,
    squadId,
    format,
    formation,
    slots: formationSlots(formation).map((s) => ({ ...s, playerId: null })),
    bench: [],
    captainId: null,
    matchLabel: '',
    notes: '',
    favorite: false,
    updatedAt: Date.now(),
  }
}

/**
 * Repart d'une compo pour un autre match : mêmes places, banc, capitaine et notes,
 * mais sans le titre du match précédent ni le favori.
 */
export function duplicateLineup(source: Lineup, name: string): Lineup {
  return {
    ...source,
    id: newId(),
    name,
    slots: source.slots.map((s) => ({ ...s })),
    bench: [...source.bench],
    matchLabel: '',
    favorite: false,
    updatedAt: Date.now(),
  }
}

/** Favorites d'abord, puis les plus récentes. */
export function sortLineups<T extends Pick<Lineup, 'favorite' | 'updatedAt'>>(list: T[]): T[] {
  return [...list].sort((a, b) => Number(b.favorite) - Number(a.favorite) || b.updatedAt - a.updatedAt)
}

/** Change de formation : les joueurs gardent leur rang (gardien, puis défense…), les places reprennent le modèle. */
export function applyFormation(lineup: Lineup, formation: string, format: Format = lineup.format): Lineup {
  const template = formationSlots(formation)
  const placed = lineup.slots.map((s) => s.playerId)
  const slots = template.map((s, i) => ({ ...s, playerId: placed[i] ?? null }))
  // Passage de 11 à 8 : les joueurs en trop vont sur le banc
  const overflow = placed.slice(template.length).filter((id): id is string => id !== null)
  return { ...lineup, format, formation, slots, bench: [...lineup.bench, ...overflow.filter((id) => !lineup.bench.includes(id))] }
}

/** Place un joueur sur une place ; s'il était déjà ailleurs (terrain ou banc), les deux échangent. */
export function assignPlayer(lineup: Lineup, slotIndex: number, playerId: string): Lineup {
  const target = lineup.slots[slotIndex]
  if (!target) return lineup
  const from = lineup.slots.findIndex((s) => s.playerId === playerId)
  const slots = lineup.slots.map((s) => ({ ...s }))
  let bench = lineup.bench.filter((id) => id !== playerId)
  if (from >= 0) slots[from]!.playerId = target.playerId
  else if (target.playerId && lineup.bench.includes(playerId)) bench = [...bench, target.playerId]
  slots[slotIndex]!.playerId = playerId
  return { ...lineup, slots, bench }
}

export function clearSlot(lineup: Lineup, slotIndex: number): Lineup {
  return { ...lineup, slots: lineup.slots.map((s, i) => (i === slotIndex ? { ...s, playerId: null } : s)) }
}

export function moveSlot(lineup: Lineup, slotIndex: number, x: number, y: number): Lineup {
  const p = clampPosition(x, y)
  return { ...lineup, slots: lineup.slots.map((s, i) => (i === slotIndex ? { ...s, ...p } : s)) }
}

export function addToBench(lineup: Lineup, playerId: string): Lineup {
  if (lineup.bench.includes(playerId)) return lineup
  return {
    ...lineup,
    slots: lineup.slots.map((s) => (s.playerId === playerId ? { ...s, playerId: null } : s)),
    bench: [...lineup.bench, playerId],
  }
}

export function removeFromBench(lineup: Lineup, playerId: string): Lineup {
  return { ...lineup, bench: lineup.bench.filter((id) => id !== playerId) }
}

export function toggleCaptain(lineup: Lineup, playerId: string): Lineup {
  return { ...lineup, captainId: lineup.captainId === playerId ? null : playerId }
}

/** Retire d'une compo les joueurs supprimés de l'effectif. */
export function pruneLineup(lineup: Lineup, squad: Squad): Lineup {
  const ids = new Set(squad.players.map((p) => p.id))
  return {
    ...lineup,
    slots: lineup.slots.map((s) => (s.playerId && !ids.has(s.playerId) ? { ...s, playerId: null } : s)),
    bench: lineup.bench.filter((id) => ids.has(id)),
    captainId: lineup.captainId && ids.has(lineup.captainId) ? lineup.captainId : null,
  }
}

/* ---------- Effectif ---------- */

export function sortPlayers(players: Player[]): Player[] {
  return [...players].sort((a, b) => (a.number ?? 999) - (b.number ?? 999) || a.name.localeCompare(b.name, 'fr'))
}

/** « 10 Dupont » ou « Dupont 10 » ou « Dupont » : une ligne par joueur. */
export function parsePlayerLines(text: string): Omit<Player, 'id'>[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/\s+/g, ' '))
    .filter(Boolean)
    .map((line) => {
      const lead = /^(\d{1,2})[\s.:-]+(.+)$/.exec(line)
      const tail = /^(.+?)[\s.:-]+(\d{1,2})$/.exec(line)
      if (lead) return { number: Number(lead[1]), name: lead[2]!.slice(0, 40) }
      if (tail) return { number: Number(tail[2]), name: tail[1]!.slice(0, 40) }
      return { number: null, name: line.slice(0, 40) }
    })
}

/** Nom court affiché sous le pion : « Jean Dupont » → « J. Dupont ». */
export function shortName(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length < 2 || name.length <= 12) return name.trim()
  return `${parts[0]!.charAt(0)}. ${parts.slice(1).join(' ')}`
}
