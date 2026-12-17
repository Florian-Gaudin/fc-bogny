/**
 * Buvette. Les produits sont communs à tout le club (base), avec une copie sur l'appareil pour
 * encaisser sans réseau. Les ventes restent sur l'appareil (IndexedDB).
 */
import { createStore, get, set, update } from 'idb-keyval'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Json } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../auth/authContext'
import { newId } from '../tactics/logic'
import { useBuvetteAccess } from './access'
import { DEFAULT_PRODUCTS, type PaymentMethod, type Product, type Sale, type SaleLine } from './logic'

const db = createStore('fc-bogny', 'local')
const PRODUCTS = 'buvette:products'
const SALES = 'buvette:sales'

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

function asSale(x: unknown): Sale | null {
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

export async function loadSales(): Promise<Sale[]> {
  const raw = await get<unknown>(SALES, db)
  return Array.isArray(raw) ? raw.map(asSale).filter((s): s is Sale => s !== null) : []
}

/** Ajout atomique : deux encaissements rapprochés ne s'écrasent pas. */
export async function addSale(sale: Sale): Promise<void> {
  await update<unknown[]>(SALES, (list) => [...(Array.isArray(list) ? list : []), sale], db)
}

export async function deleteSale(id: string): Promise<void> {
  await update<unknown[]>(SALES, (list) => (Array.isArray(list) ? list : []).filter((s) => !isObj(s) || s.id !== id), db)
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

export function useSaveProducts() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: saveProducts, networkMode: 'always', onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['buvette', 'products'] }), qc.invalidateQueries({ queryKey: ['buvette', 'club-products'] })]) })
}

export function useAddSale() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: addSale, networkMode: 'always', onSuccess: () => qc.invalidateQueries({ queryKey: ['buvette', 'sales'] }) })
}

export function useDeleteSale() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: deleteSale, networkMode: 'always', onSuccess: () => qc.invalidateQueries({ queryKey: ['buvette', 'sales'] }) })
}
