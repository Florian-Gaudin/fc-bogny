/** Montants en centimes entiers : jamais de nombres à virgule pour l'argent. */

const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })

/** 1250 → « 12,50 € » */
export function formatCents(cents: number): string {
  return euros.format(cents / 100)
}

/** 1250 → « 12,50 » (pour un tableur ou un champ de saisie) */
export function centsToDecimal(cents: number): string {
  const sign = cents < 0 ? '-' : ''
  const abs = Math.abs(cents)
  return `${sign}${Math.floor(abs / 100)},${String(abs % 100).padStart(2, '0')}`
}

/** « 12,5 », « 12.50 », « 12 € » → 1250 ; null si illisible. */
export function parseEuros(text: string): number | null {
  const clean = text.replace(/\s|€/g, '').replace(',', '.')
  if (!/^\d{1,5}(\.\d{0,2})?$/.test(clean)) return null
  const [whole = '0', frac = ''] = clean.split('.')
  return Number(whole) * 100 + Number(frac.padEnd(2, '0'))
}
