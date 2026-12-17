import { fromRow, mergeSales, needsSending, type StoredSale } from './sales'

const sale = (over: Partial<StoredSale>): StoredSale => ({
  id: 'vente-aaa', at: 1, day: '2026-12-12', lines: [{ productId: 'b', name: 'Bière', emoji: '', unitCents: 250, qty: 1 }], totalCents: 250, method: 'especes', receivedCents: null, sent: false, cancelledAt: null, cancelSent: false, ...over,
})

describe('ventes communes', () => {
  it('réunit les caisses sans doublon', () => {
    const mine = [sale({ id: 'a', at: 2 }), sale({ id: 'b', at: 3 })]
    const club = [sale({ id: 'a', at: 2, sent: true }), sale({ id: 'autre', at: 1, sent: true })]
    const merged = mergeSales(mine, club)
    expect(merged.map((s) => s.id)).toEqual(['autre', 'a', 'b'])
    expect(merged.filter(needsSending).map((s) => s.id)).toEqual(['b'])
  })

  it('garde une annulation pas encore envoyée', () => {
    const [s] = mergeSales([sale({ sent: true, cancelledAt: 99 })], [sale({ sent: true })])
    expect(s).toMatchObject({ cancelledAt: 99, cancelSent: false })
    expect(needsSending(s!)).toBe(true)
  })

  it('reprend une annulation faite sur une autre caisse', () => {
    const club = fromRow({ id: 'vente-aaa', sold_at: '2026-12-12T15:00:00Z', day: '2026-12-12', lines: [], total_cents: 250, method: 'carte', received_cents: null, cancelled_at: '2026-12-12T15:05:00Z', updated_at: '' })
    const [s] = mergeSales([sale({ sent: true })], [club])
    expect(s!.cancelledAt).not.toBeNull()
    expect(needsSending(s!)).toBe(false)
  })
})
