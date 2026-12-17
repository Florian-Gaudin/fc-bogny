/** Ventes gardées sur l'appareil en attendant leur envoi, puis réunies avec celles des autres caisses. */
import type { PaymentMethod, Sale, SaleLine } from './logic'

export interface StoredSale extends Sale {
  /** Reçue par la base du club. */
  sent: boolean
  cancelledAt: number | null
  /** Annulation reçue par la base. */
  cancelSent: boolean
}

export interface SaleRow {
  id: string
  sold_at: string
  day: string
  lines: unknown
  total_cents: number
  method: string
  received_cents: number | null
  cancelled_at: string | null
  updated_at: string
}

export const needsSending = (s: StoredSale) => !s.sent || (s.cancelledAt !== null && !s.cancelSent)

export function fromRow(r: SaleRow): StoredSale {
  return {
    id: r.id,
    at: Date.parse(r.sold_at),
    day: r.day,
    lines: (Array.isArray(r.lines) ? r.lines : []) as SaleLine[],
    totalCents: r.total_cents,
    method: r.method as PaymentMethod,
    receivedCents: r.received_cents,
    sent: true,
    cancelledAt: r.cancelled_at ? Date.parse(r.cancelled_at) : null,
    cancelSent: r.cancelled_at !== null,
  }
}

/** Réunit les ventes de l'appareil et celles du club, sans doublon ni perte de ce qui reste à envoyer. */
export function mergeSales(local: StoredSale[], club: StoredSale[]): StoredSale[] {
  const all = new Map(local.map((s) => [s.id, s]))
  for (const s of club) {
    const mine = all.get(s.id)
    // Annulée ici mais pas encore envoyée : l'annulation l'emporte
    all.set(s.id, mine?.cancelledAt && !s.cancelledAt ? { ...s, cancelledAt: mine.cancelledAt, cancelSent: false } : s)
  }
  return [...all.values()].sort((a, b) => a.at - b.at)
}
