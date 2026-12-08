/**
 * Ajout d'un match à l'agenda du téléphone :
 * - Google Agenda : lien « modèle d'événement » ;
 * - Apple Calendrier / Outlook : fichier .ics (RFC 5545), généré par le module partagé.
 */
import type { CalendarEvent } from '../../../supabase/functions/_shared/ics.ts'
import { toIcsDate } from '../../../supabase/functions/_shared/ics.ts'

export { buildIcs, escapeIcsText, foldIcsLine, toIcsDate } from '../../../supabase/functions/_shared/ics.ts'
export type { CalendarEvent } from '../../../supabase/functions/_shared/ics.ts'

/** Durée réservée dans l'agenda pour un match (échauffement et après-match non compris). */
export const MATCH_DURATION_MS = 2 * 60 * 60 * 1000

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
