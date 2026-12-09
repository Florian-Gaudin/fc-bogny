/**
 * Buvette : produits et ventes enregistrés sur l'appareil (IndexedDB), sans compte ni réseau.
 */
import { createStore, get, set, update } from 'idb-keyval'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { newId } from '../tactics/logic'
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

export async function saveProducts(products: Product[]): Promise<void> {
  await set(PRODUCTS, products, db)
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

export function useProducts() {
  return useQuery({ queryKey: ['buvette', 'products'], queryFn: loadProducts, ...local })
}

export function useSales() {
  return useQuery({ queryKey: ['buvette', 'sales'], queryFn: loadSales, ...local })
}

export function useSaveProducts() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: saveProducts, networkMode: 'always', onSuccess: () => qc.invalidateQueries({ queryKey: ['buvette', 'products'] }) })
}

export function useAddSale() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: addSale, networkMode: 'always', onSuccess: () => qc.invalidateQueries({ queryKey: ['buvette', 'sales'] }) })
}

export function useDeleteSale() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: deleteSale, networkMode: 'always', onSuccess: () => qc.invalidateQueries({ queryKey: ['buvette', 'sales'] }) })
}
