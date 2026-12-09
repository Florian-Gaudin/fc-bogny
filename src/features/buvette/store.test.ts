import { addSale, deleteSale, loadProducts, loadSales } from './store'

describe('buvette sur l’appareil', () => {
  it('propose la liste de départ à la première ouverture', async () => {
    const products = await loadProducts()
    expect(products.map((p) => p.name)).toContain('Bière')
    // Mêmes identifiants à la réouverture
    expect((await loadProducts()).map((p) => p.id)).toEqual(products.map((p) => p.id))
  })

  it('enregistre des ventes simultanées sans en perdre', async () => {
    const sale = (id: string) => ({
      id,
      at: Date.now(),
      day: '2026-12-12',
      lines: [{ productId: 'b', name: 'Bière', emoji: '🍺', unitCents: 250, qty: 1 }],
      totalCents: 250,
      method: 'especes' as const,
      receivedCents: 500,
    })
    await Promise.all([addSale(sale('a')), addSale(sale('b')), addSale(sale('c'))])
    expect((await loadSales()).map((s) => s.id).sort()).toEqual(['a', 'b', 'c'])
    await deleteSale('b')
    expect((await loadSales()).map((s) => s.id).sort()).toEqual(['a', 'c'])
  })
})
