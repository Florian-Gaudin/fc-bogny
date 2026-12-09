import { calendarDaysBetween, formatWeekday } from '../../lib/dates'

/** « FC Bogny » → « Bogny » : le nom sans le sigle (FC, AS, US…). */
export function clubNickname(shortName: string): string {
  const words = shortName.split(/\s+/).filter((w) => !(w.length <= 4 && w === w.toLocaleUpperCase('fr')))
  return words.join(' ') || shortName
}

/** Accroche de l'accueil : « Jour de match samedi » dans la semaine, sinon un encouragement. */
export function matchdayHeadline(nextKickoff: Date | null, now: Date, shortName: string): string {
  if (nextKickoff) {
    const days = calendarDaysBetween(now, nextKickoff)
    if (days <= 0) return 'Jour de match !'
    if (days === 1) return 'Jour de match demain'
    if (days < 7) return `Jour de match ${formatWeekday(nextKickoff)}`
  }
  return `Allez ${clubNickname(shortName)} !`
}
