const TZ = 'Europe/Paris'

const dayFormatter = new Intl.DateTimeFormat('fr-FR', {
  timeZone: TZ,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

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

/** « samedi 12 décembre » */
export function formatMatchDay(date: Date): string {
  return dayFormatter.format(date)
}

/** « 15 h 00 » (forme courante en France, lisible par tous) */
export function formatTime(date: Date): string {
  const [h = '00', m = '00'] = timeFormatter.format(date).split(':')
  return `${h} h ${m}`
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
