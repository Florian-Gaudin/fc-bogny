const parisParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Paris',
  year: 'numeric',
  month: 'numeric',
})

/** Saison sportive d'une date (bascule au 1er juillet, heure de Paris) : « 2026-2027 ». */
export function seasonFor(date: Date): string {
  const parts = parisParts.formatToParts(date)
  const year = Number(parts.find((p) => p.type === 'year')?.value)
  const month = Number(parts.find((p) => p.type === 'month')?.value)
  const start = month >= 7 ? year : year - 1
  return `${start}-${start + 1}`
}
