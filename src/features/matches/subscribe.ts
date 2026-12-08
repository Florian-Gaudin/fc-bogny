/** Liens d'abonnement au calendrier du club (flux .ics servi par l'Edge Function `calendar`). */

export function calendarFeedUrl(supabaseUrl: string, teamId?: number | null): string {
  const base = `${supabaseUrl.replace(/\/$/, '')}/functions/v1/calendar`
  return teamId ? `${base}?equipe=${teamId}` : base
}

/** webcal:// ouvre directement l'app Calendrier (iPhone, Mac) en mode abonnement. */
export function webcalUrl(feedUrl: string): string {
  return feedUrl.replace(/^https?:\/\//, 'webcal://')
}

export function googleSubscribeUrl(feedUrl: string): string {
  return `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcalUrl(feedUrl))}`
}

export function outlookSubscribeUrl(feedUrl: string, name: string): string {
  return `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(feedUrl)}&name=${encodeURIComponent(name)}`
}
