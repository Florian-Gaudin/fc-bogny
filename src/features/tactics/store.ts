/**
 * Tableau tactique : tout est enregistré sur l'appareil (IndexedDB), sans compte ni réseau.
 */
import { createStore, get, set, update } from 'idb-keyval'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { sortLineups, type Format, type Lineup, type Player, type Slot, type Squad } from './logic'

const db = createStore('fc-bogny', 'local')
const SQUADS = 'tactics:squads'
const LINEUPS = 'tactics:lineups'

/* ---------- Lecture prudente : les données locales peuvent dater d'une ancienne version ---------- */

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null

export function asPlayer(x: unknown): Player | null {
  if (!isObj(x) || typeof x.id !== 'string' || typeof x.name !== 'string') return null
  return { id: x.id, name: x.name, number: typeof x.number === 'number' ? x.number : null }
}

function asSquad(x: unknown): Squad | null {
  if (!isObj(x) || typeof x.id !== 'string' || typeof x.name !== 'string' || !Array.isArray(x.players)) return null
  return { id: x.id, name: x.name, players: x.players.map(asPlayer).filter((p): p is Player => p !== null), updatedAt: Number(x.updatedAt) || 0 }
}

export function asSlot(x: unknown): Slot | null {
  if (!isObj(x) || typeof x.x !== 'number' || typeof x.y !== 'number') return null
  return { x: x.x, y: x.y, role: typeof x.role === 'string' ? x.role : '', playerId: typeof x.playerId === 'string' ? x.playerId : null }
}

function asLineup(x: unknown): Lineup | null {
  if (!isObj(x) || typeof x.id !== 'string' || typeof x.squadId !== 'string' || !Array.isArray(x.slots)) return null
  const format: Format = x.format === 8 ? 8 : 11
  return {
    id: x.id,
    name: typeof x.name === 'string' ? x.name : 'Compo',
    squadId: x.squadId,
    format,
    formation: typeof x.formation === 'string' ? x.formation : format === 8 ? '3-3-1' : '4-4-2',
    slots: x.slots.map(asSlot).filter((s): s is Slot => s !== null),
    bench: Array.isArray(x.bench) ? x.bench.filter((id): id is string => typeof id === 'string') : [],
    captainId: typeof x.captainId === 'string' ? x.captainId : null,
    matchLabel: typeof x.matchLabel === 'string' ? x.matchLabel : '',
    notes: typeof x.notes === 'string' ? x.notes : '',
    favorite: x.favorite === true,
    updatedAt: Number(x.updatedAt) || 0,
  }
}

export async function loadSquads(): Promise<Squad[]> {
  const raw = await get<unknown>(SQUADS, db)
  return Array.isArray(raw) ? raw.map(asSquad).filter((s): s is Squad => s !== null) : []
}

export async function loadLineups(): Promise<Lineup[]> {
  const raw = await get<unknown>(LINEUPS, db)
  const list = Array.isArray(raw) ? raw.map(asLineup).filter((l): l is Lineup => l !== null) : []
  return sortLineups(list)
}

export async function putSquad(squad: Squad): Promise<void> {
  const list = await loadSquads()
  const next = { ...squad, updatedAt: Date.now() }
  await set(SQUADS, list.some((s) => s.id === squad.id) ? list.map((s) => (s.id === squad.id ? next : s)) : [...list, next], db)
}

export async function removeSquad(id: string): Promise<void> {
  await set(SQUADS, (await loadSquads()).filter((s) => s.id !== id), db)
  await set(LINEUPS, (await loadLineups()).filter((l) => l.squadId !== id), db)
}

// Lecture et écriture en une seule transaction : deux enregistrements rapprochés ne s'écrasent pas
function updateLineups(fn: (list: Lineup[]) => Lineup[]): Promise<void> {
  return update<unknown>(
    LINEUPS,
    (raw) => fn(Array.isArray(raw) ? raw.map(asLineup).filter((l): l is Lineup => l !== null) : []),
    db,
  )
}

export function putLineup(lineup: Lineup): Promise<void> {
  const next = { ...lineup, updatedAt: Date.now() }
  return updateLineups((list) => (list.some((l) => l.id === lineup.id) ? list.map((l) => (l.id === lineup.id ? next : l)) : [next, ...list]))
}

/** Favori d'une compo du téléphone (sans changer sa date de modification). */
export function setLocalFavorite(id: string, favorite: boolean): Promise<void> {
  return updateLineups((list) => list.map((l) => (l.id === id ? { ...l, favorite } : l)))
}

export async function removeLineup(id: string): Promise<void> {
  await set(LINEUPS, (await loadLineups()).filter((l) => l.id !== id), db)
}

/* ---------- Hooks ---------- */

// Données locales : les requêtes tournent même sans réseau
const local = { networkMode: 'always' as const, staleTime: Infinity }

export function useSquads() {
  return useQuery({ queryKey: ['tactics', 'squads'], queryFn: loadSquads, ...local })
}

export function useLineups() {
  return useQuery({ queryKey: ['tactics', 'lineups'], queryFn: loadLineups, ...local })
}

export function useSaveSquad() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: putSquad,
    networkMode: 'always',
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tactics'] }),
  })
}

export function useDeleteSquad() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: removeSquad, networkMode: 'always', onSuccess: () => qc.invalidateQueries({ queryKey: ['tactics'] }) })
}

export function useSaveLineup() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: putLineup,
    networkMode: 'always',
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tactics', 'lineups'] }),
  })
}

export function useDeleteLineup() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: removeLineup, networkMode: 'always', onSuccess: () => qc.invalidateQueries({ queryKey: ['tactics', 'lineups'] }) })
}
