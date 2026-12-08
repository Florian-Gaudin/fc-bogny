/**
 * Ajout d'un match à l'agenda du téléphone :
 * - Google Agenda : lien « modèle d'événement » ;
 * - Apple Calendrier / Outlook : fichier .ics (RFC 5545).
 */

export interface CalendarEvent {
  uid: string
  title: string
  start: Date
  end: Date
  location?: string | null
  description?: string | null
  url?: string | null
}

/** Durée réservée dans l'agenda pour un match (échauffement et après-match non compris). */
export const MATCH_DURATION_MS = 2 * 60 * 60 * 1000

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

export function buildIcs(events: CalendarEvent[], now: Date = new Date()): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//FC Bogny-sur-Meuse//App du club//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ]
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
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(foldIcsLine).join('\r\n') + '\r\n'
}

export function googleCalendarUrl(e: CalendarEvent): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: e.title,
    dates: `${toIcsDate(e.start)}/${toIcsDate(e.end)}`,
    ctz: 'Europe/Paris',
  })
  if (e.location) params.set('location', e.location)
  const details = [e.description, e.url].filter(Boolean).join('\n\n')
  if (details) params.set('details', details)
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

/** Télécharge le .ics : Safari (iPhone, Mac) propose alors « Ajouter au calendrier ». */
export function downloadIcs(filename: string, ics: string): void {
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.append(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
