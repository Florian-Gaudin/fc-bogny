/**
 * Flux iCalendar public du club : https://<projet>.supabase.co/functions/v1/calendar
 * Option : ?equipe=<id> pour ne suivre qu'une équipe.
 * S'abonner depuis l'agenda du téléphone : les nouveaux matchs et les changements
 * d'horaire arrivent tout seuls. Données publiques uniquement (calendrier du club).
 */
import { buildIcs, type CalendarEvent } from '../_shared/ics.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const APP_URL = Deno.env.get('APP_URL') ?? 'https://florian-gaudin.github.io/fc-bogny/'
const MATCH_DURATION_MS = 2 * 60 * 60 * 1000
const HISTORY_DAYS = 60

function publishableKey(): string {
  const raw = Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')
  if (raw) {
    try {
      const keys = JSON.parse(raw) as Record<string, string>
      const key = keys.default ?? Object.values(keys)[0]
      if (key) return key
    } catch {
      // repli ci-dessous
    }
  }
  return Deno.env.get('SUPABASE_ANON_KEY') ?? ''
}

interface MatchRow {
  id: number
  opponent: string
  is_home: boolean
  kickoff_at: string
  meeting_at: string | null
  venue_name: string | null
  venue_address: string | null
  competition: string | null
  status: 'prevu' | 'joue' | 'reporte' | 'annule'
  score_for: number | null
  score_against: number | null
  updated_at: string
  team: { id: number; name: string } | null
}

interface ClubRow {
  name: string
  short_name: string
}

const timeFormatter = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' })
const formatTime = (d: Date) => timeFormatter.format(d).replace(':', ' h ')

function venueLabel(name: string | null, address: string | null): string | null {
  if (name && address) {
    return address.toLowerCase().includes(name.toLowerCase()) ? address : `${name} — ${address}`
  }
  return name ?? address
}

export function matchToEvent(m: MatchRow, club: ClubRow): CalendarEvent {
  const start = new Date(m.kickoff_at)
  const [home, away] = m.is_home ? [club.short_name, m.opponent] : [m.opponent, club.short_name]
  const [homeScore, awayScore] = m.is_home ? [m.score_for, m.score_against] : [m.score_against, m.score_for]
  const played = m.status === 'joue' && homeScore !== null && awayScore !== null
  let title = played ? `${home} ${homeScore} – ${awayScore} ${away}` : `${home} – ${away}`
  if (m.team) title += ` (${m.team.name})`
  if (m.status === 'reporte') title = `REPORTÉ · ${title}`
  if (m.status === 'annule') title = `ANNULÉ · ${title}`

  const description = [
    m.competition,
    m.meeting_at ? `Rendez-vous : ${formatTime(new Date(m.meeting_at))}` : null,
    `Coup d’envoi : ${formatTime(start)}`,
  ]
    .filter(Boolean)
    .join('\n')

  return {
    uid: `match-${m.id}@fc-bogny`,
    title,
    start,
    end: new Date(start.getTime() + MATCH_DURATION_MS),
    location: venueLabel(m.venue_name, m.venue_address),
    description,
    url: APP_URL,
    status: m.status === 'annule' ? 'CANCELLED' : m.status === 'reporte' ? 'TENTATIVE' : 'CONFIRMED',
    lastModified: new Date(m.updated_at),
  }
}

async function rest<T>(path: string): Promise<T> {
  const key = publishableKey()
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers: { apikey: key, Accept: 'application/json' } })
  if (!res.ok) throw new Error(`REST ${res.status}`)
  return (await res.json()) as T
}

Deno.serve(async (req) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return new Response('Méthode non autorisée', { status: 405 })
  }
  try {
    const url = new URL(req.url)
    const teamParam = url.searchParams.get('equipe')
    const teamId = teamParam && /^\d+$/.test(teamParam) ? teamParam : null
    const since = new Date(Date.now() - HISTORY_DAYS * 86_400_000).toISOString()

    const query = new URLSearchParams({
      select:
        'id,opponent,is_home,kickoff_at,meeting_at,venue_name,venue_address,competition,status,score_for,score_against,updated_at,team:teams(id,name)',
      kickoff_at: `gte.${since}`,
      order: 'kickoff_at.asc',
      limit: '500',
    })
    if (teamId) query.set('team_id', `eq.${teamId}`)

    const [matches, clubs] = await Promise.all([
      rest<MatchRow[]>(`matches?${query.toString()}`),
      rest<ClubRow[]>('club_settings?select=name,short_name&id=eq.1'),
    ])
    const club = clubs[0] ?? { name: 'FC Bogny-sur-Meuse', short_name: 'FC Bogny' }
    const teamName = teamId ? matches.find((m) => m.team)?.team?.name : null
    const name = teamName ? `${club.short_name} · ${teamName}` : club.name

    const ics = buildIcs(
      matches.map((m) => matchToEvent(m, club)),
      new Date(),
      { name, refreshInterval: 'PT6H' },
    )
    return new Response(req.method === 'HEAD' ? null : ics, {
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': 'inline; filename="fc-bogny.ics"',
        'Cache-Control': 'public, max-age=900',
        'Access-Control-Allow-Origin': '*',
      },
    })
  } catch (error) {
    console.error(error)
    return new Response('Calendrier momentanément indisponible', { status: 503 })
  }
})
