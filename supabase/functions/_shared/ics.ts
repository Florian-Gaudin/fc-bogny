/**
 * Génération de fichiers iCalendar (RFC 5545), sans dépendance.
 * Partagé entre l'app (ajout d'un match) et l'Edge Function `calendar` (abonnement).
 */

export interface CalendarEvent {
  uid: string
  title: string
  start: Date
  end: Date
  location?: string | null
  description?: string | null
  url?: string | null
  status?: 'CONFIRMED' | 'TENTATIVE' | 'CANCELLED'
  /** Dernière modification : permet aux agendas abonnés de prendre en compte les changements. */
  lastModified?: Date | null
}

export interface CalendarOptions {
  /** Nom affiché dans l'agenda abonné. */
  name?: string
  /** Fréquence de mise à jour suggérée aux agendas abonnés (ex. « PT6H »). */
  refreshInterval?: string
}

/** 2026-12-12T14:00:00Z → 20261212T140000Z */
export function toIcsDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

/** Échappement des textes ICS : \ ; , et retours à la ligne. */
export function escapeIcsText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
}

/** Replie une ligne à 75 octets (les caractères accentués comptent pour plusieurs octets). */
export function foldIcsLine(line: string): string {
  const encoder = new TextEncoder()
  const parts: string[] = []
  let current = ''
  let bytes = 0
  for (const char of line) {
    const size = encoder.encode(char).length
    const limit = parts.length === 0 ? 75 : 74 // les suites commencent par une espace
    if (bytes + size > limit) {
      parts.push(current)
      current = ''
      bytes = 0
    }
    current += char
    bytes += size
  }
  parts.push(current)
  return parts.join('\r\n ')
}

export function buildIcs(events: CalendarEvent[], now: Date = new Date(), options: CalendarOptions = {}): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//FC Bogny-sur-Meuse//App du club//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ]
  if (options.name) {
    lines.push(`X-WR-CALNAME:${escapeIcsText(options.name)}`, 'X-WR-TIMEZONE:Europe/Paris')
  }
  if (options.refreshInterval) {
    lines.push(`REFRESH-INTERVAL;VALUE=DURATION:${options.refreshInterval}`, `X-PUBLISHED-TTL:${options.refreshInterval}`)
  }
  for (const e of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.uid}`,
      `DTSTAMP:${toIcsDate(now)}`,
      `DTSTART:${toIcsDate(e.start)}`,
      `DTEND:${toIcsDate(e.end)}`,
      `SUMMARY:${escapeIcsText(e.title)}`,
    )
    if (e.location) lines.push(`LOCATION:${escapeIcsText(e.location)}`)
    if (e.description) lines.push(`DESCRIPTION:${escapeIcsText(e.description)}`)
    if (e.url) lines.push(`URL:${e.url}`)
    if (e.status) lines.push(`STATUS:${e.status}`)
    if (e.lastModified) {
      lines.push(`LAST-MODIFIED:${toIcsDate(e.lastModified)}`)
      // SEQUENCE croissante à chaque modification (en secondes depuis 2026)
      lines.push(`SEQUENCE:${Math.max(0, Math.floor((e.lastModified.getTime() - Date.UTC(2026, 0, 1)) / 1000))}`)
    }
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(foldIcsLine).join('\r\n') + '\r\n'
}
