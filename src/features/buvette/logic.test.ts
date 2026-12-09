import { toCsv } from '../../lib/csv'
import { centsToDecimal, formatCents, parseEuros } from '../../lib/money'
import {
  addToCart,
  cartCount,
  cartTotal,
  changeDue,
  dayOf,
  removeOne,
  salesDays,
  salesRows,
  summarize,
  summaryRows,
  usefulShortcuts,
  type Product,
  type Sale,
} from './logic'

const biere: Product = { id: 'b', name: 'Bière', priceCents: 250, emoji: '🍺', active: true }
const cafe: Product = { id: 'c', name: 'Café', priceCents: 100, emoji: '☕', active: true }

describe('montants', () => {
  it('affiche et lit des euros sans erreur d’arrondi', () => {
    expect(formatCents(1250)).toMatch(/^12,50\s€$/)
    expect(centsToDecimal(5)).toBe('0,05')
    expect(parseEuros('12,5')).toBe(1250)
    expect(parseEuros('20 €')).toBe(2000)
    expect(parseEuros('0.1')).toBe(10)
    expect(parseEuros('abc')).toBeNull()
    expect(parseEuros('1,234')).toBeNull()
    // 0,1 + 0,2 en centimes : 30, pas 30,000000000000004
    expect(10 + 20).toBe(30)
  })
})

describe('panier', () => {
  it('ajoute, regroupe et retire des articles', () => {
    let cart = addToCart([], biere)
    cart = addToCart(cart, biere)
    cart = addToCart(cart, cafe)
    expect(cartCount(cart)).toBe(3)
    expect(cartTotal(cart)).toBe(600)
    cart = removeOne(cart, 'b')
    expect(cart.find((l) => l.productId === 'b')?.qty).toBe(1)
    cart = removeOne(cart, 'c')
    expect(cart.map((l) => l.productId)).toEqual(['b'])
  })

  it('fige le prix au moment de l’ajout', () => {
    const cart = addToCart([], biere)
    expect(cartTotal(addToCart(cart, { ...biere, priceCents: 300 }))).toBe(500)
  })

  it('calcule la monnaie à rendre', () => {
    expect(changeDue(650, 1000)).toBe(350)
    expect(changeDue(650, 650)).toBe(0)
    expect(changeDue(650, 500)).toBeNull()
    expect(usefulShortcuts(650)).toEqual([1000, 2000, 5000])
    expect(usefulShortcuts(6000)).toEqual([])
  })

  it('range une vente dans la journée de Paris', () => {
    expect(dayOf(Date.parse('2026-12-12T23:30:00Z'))).toBe('2026-12-13')
  })
})

describe('bilan de la journée', () => {
  const sale = (id: string, day: string, lines: Sale['lines'], method: Sale['method']): Sale => ({
    id,
    at: Date.parse(`${day}T15:00:00+01:00`) + Number(id),
    day,
    lines,
    totalCents: cartTotal(lines),
    method,
    receivedCents: null,
  })
  const line = (p: Product, qty: number, unitCents = p.priceCents) => ({ productId: p.id, name: p.name, emoji: p.emoji, unitCents, qty })
  const sales = [
    sale('1', '2026-12-12', [line(biere, 2), line(cafe, 1)], 'especes'),
    sale('2', '2026-12-12', [line(biere, 1)], 'carte'),
    sale('3', '2026-12-12', [line(biere, 1, 300)], 'especes'),
    sale('4', '2026-12-13', [line(cafe, 5)], 'cheque'),
  ]

  it('compte ventes, articles, produits et moyens de paiement', () => {
    const s = summarize('2026-12-12', sales)
    expect(s.salesCount).toBe(3)
    expect(s.itemsCount).toBe(5)
    expect(s.totalCents).toBe(500 + 100 + 250 + 300)
    expect(s.byMethod).toEqual({ especes: 900, carte: 250, cheque: 0 })
    expect(s.products.map((p) => [p.name, p.qty, p.totalCents])).toEqual([
      ['Bière', 3, 750],
      ['Bière', 1, 300],
      ['Café', 1, 100],
    ])
  })

  it('liste les journées de la plus récente à la plus ancienne', () => {
    expect(salesDays(sales)).toEqual(['2026-12-13', '2026-12-12'])
  })

  it('exporte un CSV lisible par Excel en français', () => {
    const csv = toCsv(summaryRows(summarize('2026-12-12', sales)))
    expect(csv.charCodeAt(0)).toBe(0xfeff)
    expect(csv).toContain('Bière;3;7,50')
    expect(csv).toContain('Total (€);11,50')
    const detail = toCsv(salesRows(sales.filter((s) => s.day === '2026-12-12')))
    expect(detail.split('\r\n')[1]).toBe('2026-12-12;15:00;1;Bière;2;2,50;5,00;Espèces')
  })

  it('protège les cellules qui contiennent un point-virgule', () => {
    expect(toCsv([['Café; crème', 'dit "bon"']])).toContain('"Café; crème";"dit ""bon"""')
  })
})
