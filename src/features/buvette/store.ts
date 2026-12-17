/**
 * Buvette. Les produits sont communs à tout le club (base), avec une copie sur l'appareil pour
 * encaisser sans réseau. Les ventes sont d'abord écrites sur l'appareil, puis envoyées au club dès qu'il y a
 * du réseau, et réunies avec celles des autres caisses.
 */
import { createStore, get, set, update } from 'idb-keyval'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Json } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../auth/authContext'
import { newId } from '../tactics/logic'
import { useBuvetteAccess } from './access'
import { DEFAULT_PRODUCTS, type PaymentMethod, type Product, type Sale, type SaleLine } from './logic'
import { fromRow, mergeSales, needsSending, type StoredSale } from './sales'

const db = createStore('fc-bogny', 'local')
const PRODUCTS = 'buvette:products'
const SALES = 'buvette:sales'
const SALES_SEEN = 'buvette:sales-vues'

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null
const isCents = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0
const METHODS: PaymentMethod[] = ['especes', 'carte', 'cheque']

function asProduct(x: unknown): Product | null {
  if (!isObj(x) || typeof x.id !== 'string' || typeof x.name !== 'string' || !isCents(x.priceCents)) return null
  return { id: x.id, name: x.name, priceCents: x.priceCents, emoji: typeof x.emoji === 'string' ? x.emoji : '', active: x.active !== false }
}

function asLine(x: unknown): SaleLine | null {
  if (!isObj(x) || typeof x.name !== 'string' || !isCents(x.unitCents) || !isCents(x.qty) || x.qty === 0) return null
  return { productId: String(x.productId ?? ''), name: x.name, emoji: typeof x.emoji === 'string' ? x.emoji : '', unitCents: x.unitCents, qty: x.qty }
}

function asSale(x: unknown): StoredSale | null {
  if (!isObj(x) || typeof x.id !== 'string' || typeof x.at !== 'number' || typeof x.day !== 'string' || !Array.isArray(x.lines)) return null
  const lines = x.lines.map(asLine).filter((l): l is SaleLine => l !== null)
  if (lines.length === 0 || !isCents(x.totalCents)) return null
  return {
    id: x.id,
    at: x.at,
    day: x.day,
    lines,
    totalCents: x.totalCents,
    method: METHODS.includes(x.method as PaymentMethod) ? (x.method as PaymentMethod) : 'especes',
    receivedCents: isCents(x.receivedCents) ? x.receivedCents : null,
    sent: x.sent === true,
    cancelledAt: typeof x.cancelledAt === 'number' ? x.cancelledAt : null,
    cancelSent: x.cancelSent === true,
  }
}

/** Produits ; à la première ouverture, la liste de départ. */
export async function loadProducts(): Promise<Product[]> {
  const raw = await get<unknown>(PRODUCTS, db)
  if (!Array.isArray(raw)) {
    const initial = DEFAULT_PRODUCTS.map((p) => ({ ...p, id: newId() }))
    await set(PRODUCTS, initial, db)
    return initial
  }
  return raw.map(asProduct).filter((p): p is Product => p !== null)
}

export async function saveLocalProducts(products: Product[]): Promise<void> {
  await set(PRODUCTS, products, db)
}

/** Liste du club, ou null si elle n'a encore jamais été enregistrée. */
async function fetchClubProducts(): Promise<Product[] | null> {
  const { data, error } = await supabase!.from('buvette_catalog').select('products').eq('id', 1).maybeSingle()
  if (error) throw error
  if (!data) return null
  return (Array.isArray(data.products) ? data.products : []).map(asProduct).filter((p): p is Product => p !== null)
}

async function saveClubProducts(products: Product[]): Promise<void> {
  const { error } = await supabase!.from('buvette_catalog').upsert({ id: 1, products: products as unknown as NonNullable<Json> })
  if (error) throw error
}

/** Dirigeants : enregistre pour tout le club, puis sur l'appareil. */
export async function saveProducts(products: Product[]): Promise<void> {
  if (supabase) await saveClubProducts(products)
  await saveLocalProducts(products)
}

function readSales(raw: unknown): StoredSale[] {
  return Array.isArray(raw) ? raw.map(asSale).filter((s): s is StoredSale => s !== null) : []
}

async function loadStoredSales(): Promise<StoredSale[]> {
  return readSales(await get<unknown>(SALES, db))
}

/** Écriture atomique : deux encaissements rapprochés ne s'écrasent pas. */
function changeSales(fn: (list: StoredSale[]) => StoredSale[]): Promise<void> {
  return update<unknown>(SALES, (raw) => fn(readSales(raw)), db)
}

/** Ventes à afficher : toutes les caisses, sans les annulées. */
export async function loadSales(): Promise<Sale[]> {
  return (await loadStoredSales()).filter((s) => s.cancelledAt === null)
}

export function addSale(sale: Sale): Promise<void> {
  return changeSales((list) => [...list, { ...sale, sent: false, cancelledAt: null, cancelSent: false }])
}

/** Annule une vente (elle reste en base, pour mémoire). */
export function deleteSale(id: string): Promise<void> {
  const now = Date.now()
  return changeSales((list) => list.map((s) => (s.id === id ? { ...s, cancelledAt: now, cancelSent: false } : s)))
}

const toIso = (ms: number) => new Date(ms).toISOString()

async function sendSales(): Promise<void> {
  const waiting = (await loadStoredSales()).filter(needsSending)
  const fresh = waiting.filter((s) => !s.sent)
  for (let i = 0; i < fresh.length; i += 200) {
    const batch = fresh.slice(i, i + 200)
    const { error } = await supabase!.from('buvette_sales').upsert(
      batch.map((s) => ({
        id: s.id,
        sold_at: toIso(s.at),
        day: s.day,
        lines: s.lines as unknown as NonNullable<Json>,
        total_cents: s.totalCents,
        method: s.method,
        received_cents: s.receivedCents,
        cancelled_at: s.cancelledAt === null ? null : toIso(s.cancelledAt),
      })),
      { onConflict: 'id', ignoreDuplicates: true },
    )
    if (error) throw error
    const cancelled = new Map(batch.map((s) => [s.id, s.cancelledAt]))
    await changeSales((list) => list.map((s) => (cancelled.has(s.id) ? { ...s, sent: true, cancelSent: s.cancelledAt !== null && cancelled.get(s.id) === s.cancelledAt } : s)))
  }
  for (const s of waiting.filter((x) => x.sent)) {
    const { error } = await supabase!.from('buvette_sales').update({ cancelled_at: toIso(s.cancelledAt!) }).eq('id', s.id)
    if (error) throw error
    await changeSales((list) => list.map((x) => (x.id === s.id ? { ...x, cancelSent: true } : x)))
  }
}

async function receiveSales(): Promise<void> {
  const since = await get<string>(SALES_SEEN, db)
  // Petit recouvrement : une vente enregistrée au même instant sur une autre caisse n'est pas oubliée
  const from = since ? toIso(Date.parse(since) - 120_000) : '2000-01-01T00:00:00Z'
  let latest = since ?? ''
  for (let at = 0; ; at += 1000) {
    const { data, error } = await supabase!
      .from('buvette_sales')
      .select('id, sold_at, day, lines, total_cents, method, received_cents, cancelled_at, updated_at')
      .gte('updated_at', from)
      .order('updated_at')
      .order('id')
      .range(at, at + 999)
    if (error) throw error
    if (data.length > 0) {
      const club = data.map(fromRow)
      await changeSales((list) => mergeSales(list, club))
      latest = data.at(-1)!.updated_at
    }
    if (data.length < 1000) break
  }
  if (latest) await set(SALES_SEEN, latest, db)
}

let running: Promise<void> | null = null

/** Envoie les ventes en attente, puis récupère celles des autres caisses. Un seul échange à la fois. */
export function syncSales(): Promise<void> {
  running ??= sendSales()
    .then(receiveSales)
    // Une vente encaissée pendant l'échange part tout de suite
    .then(sendSales)
    .finally(() => {
      running = null
    })
  return running
}

/* ---------- Hooks ---------- */

const local = { networkMode: 'always' as const, staleTime: Infinity }

/** Produits à vendre : la copie de l'appareil tout de suite, remplacée par la liste du club dès qu'elle arrive. */
export function useProducts() {
  const qc = useQueryClient()
  const { isStaff, session } = useAuth()
  const access = useBuvetteAccess()
  const onDevice = useQuery({ queryKey: ['buvette', 'products'], queryFn: loadProducts, ...local })
  const club = useQuery({
    queryKey: ['buvette', 'club-products', isStaff],
    enabled: Boolean(supabase && session) && access === 'oui',
    staleTime: 60_000,
    queryFn: async (): Promise<Product[]> => {
      // D'abord la copie de l'appareil : finie après, elle écraserait la liste du club
      const own = await qc.ensureQueryData({ queryKey: ['buvette', 'products'], queryFn: loadProducts, ...local })
      let products = await fetchClubProducts()
      if (products === null) {
        // Première fois : la liste déjà réglée sur ce téléphone devient celle du club
        products = own
        if (isStaff) await saveClubProducts(products)
      }
      await saveLocalProducts(products)
      qc.setQueryData(['buvette', 'products'], products)
      return products
    },
  })
  return { products: onDevice.data, isPending: onDevice.isPending, syncing: club.fetchStatus === 'fetching' && club.isPending, offline: club.isError || club.fetchStatus === 'paused' }
}

export function useSales() {
  return useQuery({ queryKey: ['buvette', 'sales'], queryFn: loadSales, ...local })
}

/** Échange avec le club : à l'ouverture, au retour du réseau, après chaque vente, et chaque minute. */
export function useSalesSync() {
  const qc = useQueryClient()
  const { session } = useAuth()
  const access = useBuvetteAccess()
  const enabled = Boolean(supabase && session) && access === 'oui'
  const sync = useQuery({
    queryKey: ['buvette', 'sync'],
    enabled,
    staleTime: 0,
    refetchInterval: 60_000,
    refetchOnReconnect: 'always',
    retry: false,
    queryFn: async () => {
      await syncSales()
      await qc.invalidateQueries({ queryKey: ['buvette', 'sales'] })
      return Date.now()
    },
  })
  const waiting = useQuery({ queryKey: ['buvette', 'sales', 'waiting'], queryFn: async () => (await loadStoredSales()).filter(needsSending).length, ...local })
  return { waiting: waiting.data ?? 0, syncing: sync.isFetching, failed: sync.isError || sync.fetchStatus === 'paused', shared: enabled }
}

export function useSaveProducts() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: saveProducts, networkMode: 'always', onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['buvette', 'products'] }), qc.invalidateQueries({ queryKey: ['buvette', 'club-products'] })]) })
}

export function useAddSale() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: addSale, networkMode: 'always', onSuccess: () => { void qc.invalidateQueries({ queryKey: ['buvette', 'sales'] }).then(() => qc.invalidateQueries({ queryKey: ['buvette', 'sync'] })) } })
}

export function useDeleteSale() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: deleteSale, networkMode: 'always', onSuccess: () => { void qc.invalidateQueries({ queryKey: ['buvette', 'sales'] }).then(() => qc.invalidateQueries({ queryKey: ['buvette', 'sync'] })) } })
}
