const TZ = 'Europe/Paris'

const dayFormatter = new Intl.DateTimeFormat('fr-FR', {
  timeZone: TZ,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

const weekdayFormatter = new Intl.DateTimeFormat('fr-FR', { timeZone: TZ, weekday: 'long' })

/** « samedi » (heure de Paris). */
export function formatWeekday(date: Date): string {
  return weekdayFormatter.format(date)
}

const timeFormatter = new Intl.DateTimeFormat('fr-FR', {
  timeZone: TZ,
  hour: '2-digit',
  minute: '2-digit',
})

const isoDayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const shortDayFormatter = new Intl.DateTimeFormat('fr-FR', {
  timeZone: TZ,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})

const partsFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: TZ,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

function parisParts(date: Date) {
  const parts = partsFormatter.formatToParts(date)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00'
  return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour'), minute: get('minute') }
}

/** Décalage de Paris par rapport à UTC, en minutes, à un instant donné (+60 l'hiver, +120 l'été). */
export function parisOffsetMinutes(at: Date): number {
  const p = parisParts(at)
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute)
  const atMinute = Math.floor(at.getTime() / 60_000) * 60_000
  return Math.round((asUtc - atMinute) / 60_000)
}

/** « 2026-12-12 » + « 15:00 » (heure de Paris) → instant exact, quel que soit le fuseau du téléphone. */
export function parisDateTimeToDate(date: string, time: string): Date {
  const [y = NaN, m = NaN, d = NaN] = date.split('-').map(Number)
  const [hh = NaN, mm = NaN] = time.split(':').map(Number)
  const guess = Date.UTC(y, m - 1, d, hh, mm)
  if (Number.isNaN(guess)) throw new RangeError('Date ou heure invalide')
  const first = parisOffsetMinutes(new Date(guess))
  let ts = guess - first * 60_000
  const second = parisOffsetMinutes(new Date(ts))
  if (second !== first) ts = guess - second * 60_000
  return new Date(ts)
}

/** Instant → { date: « 2026-12-12 », time: « 15:00 » } en heure de Paris (pour les champs de formulaire). */
export function toParisInputs(date: Date): { date: string; time: string } {
  const p = parisParts(date)
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` }
}

/** « sam. 12 déc. » */
export function formatShortDay(date: Date): string {
  return shortDayFormatter.format(date)
}

/** « samedi 12 décembre » */
export function formatMatchDay(date: Date): string {
  return dayFormatter.format(date)
}

/** « 15 h 00 » (forme courante en France, lisible par tous) */
export function formatTime(date: Date): string {
  const [h = '00', m = '00'] = timeFormatter.format(date).split(':')
  return `${h} h ${m}`
}

/** Heure façon tableau d'affichage : « 17:00 » (heure de Paris). */
export function formatClock(date: Date): string {
  return timeFormatter.format(date)
}

/** Nombre de jours de calendrier (heure de Paris) entre deux dates : mardi → samedi = 4. */
export function calendarDaysBetween(from: Date, to: Date): number {
  const a = Date.parse(`${isoDayFormatter.format(from)}T00:00:00Z`)
  const b = Date.parse(`${isoDayFormatter.format(to)}T00:00:00Z`)
  return Math.round((b - a) / 86_400_000)
}

/** Libellé du compte à rebours, tel qu'on le dirait au club. */
export function countdownLabel(target: Date, now: Date): string {
  const diffMs = target.getTime() - now.getTime()
  if (diffMs <= 0) return 'C’est parti !'
  const days = calendarDaysBetween(now, target)
  if (days >= 2) return `Dans ${days} jours`
  if (days === 1) return `Demain à ${formatTime(target)}`
  const minutes = Math.floor(diffMs / 60_000)
  if (minutes >= 60) return `Aujourd’hui · dans ${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`
  if (minutes >= 1) return `Dans ${minutes} min`
  return 'Coup d’envoi imminent'
}
