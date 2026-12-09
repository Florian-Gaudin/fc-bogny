/**
 * Caisse de la buvette : produits, panier, encaissement, bilan. Logique pure, testée.
 * Tous les montants sont en centimes entiers.
 */
import { toParisInputs } from '../../lib/dates'
import { centsToDecimal } from '../../lib/money'

export interface Product {
  id: string
  name: string
  priceCents: number
  emoji: string
  active: boolean
}

export type PaymentMethod = 'especes' | 'carte' | 'cheque'

export const METHOD_LABELS: Record<PaymentMethod, string> = {
  especes: 'Espèces',
  carte: 'Carte',
  cheque: 'Chèque',
}

/** Ligne de vente : le nom et le prix sont figés au moment de la vente. */
export interface SaleLine {
  productId: string
  name: string
  emoji: string
  unitCents: number
  qty: number
}

export interface Sale {
  id: string
  /** Horodatage (ms). */
  at: number
  /** Journée de la buvette, heure de Paris : « 2026-12-12 ». */
  day: string
  lines: SaleLine[]
  totalCents: number
  method: PaymentMethod
  /** Espèces : montant donné par le client (pour mémoire). */
  receivedCents: number | null
}

/** Liste de départ, modifiable dans « Produits et prix ». */
export const DEFAULT_PRODUCTS: Omit<Product, 'id'>[] = [
  { name: 'Bière', priceCents: 250, emoji: '🍺', active: true },
  { name: 'Soft', priceCents: 150, emoji: '🥤', active: true },
  { name: 'Eau', priceCents: 100, emoji: '💧', active: true },
  { name: 'Café', priceCents: 100, emoji: '☕', active: true },
  { name: 'Chocolat chaud', priceCents: 150, emoji: '🍫', active: true },
  { name: 'Sandwich', priceCents: 350, emoji: '🥪', active: true },
  { name: 'Frites', priceCents: 250, emoji: '🍟', active: true },
  { name: 'Crêpe', priceCents: 200, emoji: '🥞', active: true },
]

/** Raccourcis du montant donné par le client. */
export const CASH_SHORTCUTS = [500, 1000, 2000, 5000]

/* ---------- Panier ---------- */

export type Cart = SaleLine[]

export function addToCart(cart: Cart, product: Product): Cart {
  const existing = cart.find((l) => l.productId === product.id)
  if (existing) return cart.map((l) => (l.productId === product.id ? { ...l, qty: l.qty + 1 } : l))
  return [...cart, { productId: product.id, name: product.name, emoji: product.emoji, unitCents: product.priceCents, qty: 1 }]
}

export function removeOne(cart: Cart, productId: string): Cart {
  return cart.flatMap((l) => (l.productId !== productId ? [l] : l.qty > 1 ? [{ ...l, qty: l.qty - 1 }] : []))
}

export function cartTotal(lines: SaleLine[]): number {
  return lines.reduce((sum, l) => sum + l.unitCents * l.qty, 0)
}

export function cartCount(lines: SaleLine[]): number {
  return lines.reduce((sum, l) => sum + l.qty, 0)
}

/** Monnaie à rendre ; null si le montant donné ne suffit pas. */
export function changeDue(totalCents: number, receivedCents: number): number | null {
  return receivedCents >= totalCents ? receivedCents - totalCents : null
}

/** Raccourcis utiles : seulement ceux qui couvrent le total. */
export function usefulShortcuts(totalCents: number): number[] {
  return CASH_SHORTCUTS.filter((c) => c >= totalCents)
}

export function dayOf(at: number): string {
  return toParisInputs(new Date(at)).date
}

/* ---------- Bilan ---------- */

export interface ProductSummary {
  name: string
  emoji: string
  qty: number
  totalCents: number
}

export interface DaySummary {
  day: string
  salesCount: number
  itemsCount: number
  totalCents: number
  byMethod: Record<PaymentMethod, number>
  products: ProductSummary[]
}

export function summarize(day: string, sales: Sale[]): DaySummary {
  const ofDay = sales.filter((s) => s.day === day)
  const byMethod: Record<PaymentMethod, number> = { especes: 0, carte: 0, cheque: 0 }
  const products = new Map<string, ProductSummary>()
  for (const sale of ofDay) {
    byMethod[sale.method] += sale.totalCents
    for (const l of sale.lines) {
      // Même produit vendu à deux prix dans la journée : deux lignes distinctes
      const key = `${l.productId}|${l.unitCents}`
      const p = products.get(key) ?? { name: l.name, emoji: l.emoji, qty: 0, totalCents: 0 }
      p.qty += l.qty
      p.totalCents += l.qty * l.unitCents
      products.set(key, p)
    }
  }
  return {
    day,
    salesCount: ofDay.length,
    itemsCount: ofDay.reduce((n, s) => n + cartCount(s.lines), 0),
    totalCents: ofDay.reduce((n, s) => n + s.totalCents, 0),
    byMethod,
    products: [...products.values()].sort((a, b) => b.qty - a.qty || a.name.localeCompare(b.name, 'fr')),
  }
}

/** Journées où il y a eu des ventes, de la plus récente à la plus ancienne. */
export function salesDays(sales: Sale[]): string[] {
  return [...new Set(sales.map((s) => s.day))].sort().reverse()
}

/* ---------- Export CSV (Excel en français) ---------- */

const money = centsToDecimal

/** Bilan d'une journée : produits, moyens de paiement, total. */
export function summaryRows(s: DaySummary): (string | number)[][] {
  return [
    ['Bilan de la buvette', s.day],
    [],
    ['Produit', 'Quantité', 'Montant (€)'],
    ...s.products.map((p) => [p.name, p.qty, money(p.totalCents)]),
    [],
    ['Moyen de paiement', 'Montant (€)'],
    ...(Object.keys(METHOD_LABELS) as PaymentMethod[]).map((m) => [METHOD_LABELS[m], money(s.byMethod[m])]),
    [],
    ['Ventes', s.salesCount],
    ['Articles', s.itemsCount],
    ['Total (€)', money(s.totalCents)],
  ]
}

/** Détail des ventes (une ligne par article vendu). */
export function salesRows(sales: Sale[]): (string | number)[][] {
  const time = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' })
  return [
    ['Date', 'Heure', 'Vente', 'Produit', 'Quantité', 'Prix unitaire (€)', 'Montant (€)', 'Paiement'],
    ...[...sales]
      .sort((a, b) => a.at - b.at)
      .flatMap((s, i) =>
        s.lines.map((l) => [s.day, time.format(new Date(s.at)), i + 1, l.name, l.qty, money(l.unitCents), money(l.qty * l.unitCents), METHOD_LABELS[s.method]]),
      ),
  ]
}
