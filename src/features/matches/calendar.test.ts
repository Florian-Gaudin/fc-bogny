import { buildIcs, escapeIcsText, foldIcsLine, googleCalendarUrl, toIcsDate, type CalendarEvent } from './calendar'

const event: CalendarEvent = {
  uid: 'match-12@fc-bogny',
  title: 'FC Bogny – US Revin (Seniors A)',
  start: new Date('2026-12-12T14:00:00Z'),
  end: new Date('2026-12-12T16:00:00Z'),
  location: 'Stade Pierre Malicet, 08120 Bogny-sur-Meuse',
  description: 'R1 Grand-Est\nRendez-vous : 13 h 45',
  url: 'https://florian-gaudin.github.io/fc-bogny/',
}

describe('format ICS', () => {
  it('convertit les dates en UTC compact', () => {
    expect(toIcsDate(new Date('2026-12-12T14:00:00.000Z'))).toBe('20261212T140000Z')
  })

  it('échappe les caractères spéciaux', () => {
    expect(escapeIcsText('Stade, rue; ligne\nsuite \\ fin')).toBe('Stade\\, rue\\; ligne\\nsuite \\\\ fin')
  })

  it('replie les lignes longues à 75 octets, accents compris', () => {
    const line = 'DESCRIPTION:' + 'é'.repeat(60)
    const folded = foldIcsLine(line)
    const encoder = new TextEncoder()
    for (const part of folded.split('\r\n')) {
      expect(encoder.encode(part).length).toBeLessThanOrEqual(75)
    }
    expect(folded.replace(/\r\n /g, '')).toBe(line)
  })

  it('produit un calendrier valide avec un événement', () => {
    const ics = buildIcs([event], new Date('2026-12-08T20:00:00Z'))
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true)
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
    expect(ics).toContain('UID:match-12@fc-bogny\r\n')
    expect(ics).toContain('DTSTAMP:20261208T200000Z\r\n')
    expect(ics).toContain('DTSTART:20261212T140000Z\r\n')
    expect(ics).toContain('DTEND:20261212T160000Z\r\n')
    expect(ics).toContain('LOCATION:Stade Pierre Malicet\\, 08120 Bogny-sur-Meuse\r\n')
    expect(ics).toContain('DESCRIPTION:R1 Grand-Est\\nRendez-vous : 13 h 45\r\n')
    expect(ics.split('BEGIN:VEVENT')).toHaveLength(2)
  })
})

describe('flux d’abonnement', () => {
  it('nomme le calendrier et indique la fréquence de mise à jour', () => {
    const ics = buildIcs([], new Date('2026-12-08T20:00:00Z'), { name: 'FC Bogny-sur-Meuse', refreshInterval: 'PT6H' })
    expect(ics).toContain('X-WR-CALNAME:FC Bogny-sur-Meuse\r\n')
    expect(ics).toContain('REFRESH-INTERVAL;VALUE=DURATION:PT6H\r\n')
  })

  it('signale un match annulé et sa dernière modification', () => {
    const ics = buildIcs(
      [{ ...event, status: 'CANCELLED', lastModified: new Date('2026-12-10T08:00:00Z') }],
      new Date('2026-12-10T09:00:00Z'),
    )
    expect(ics).toContain('STATUS:CANCELLED\r\n')
    expect(ics).toContain('LAST-MODIFIED:20261210T080000Z\r\n')
    expect(ics).toMatch(/SEQUENCE:\d+\r\n/)
  })
})

describe('googleCalendarUrl', () => {
  it('pré-remplit l’événement Google Agenda', () => {
    const url = new URL(googleCalendarUrl(event))
    expect(url.origin + url.pathname).toBe('https://calendar.google.com/calendar/render')
    expect(url.searchParams.get('action')).toBe('TEMPLATE')
    expect(url.searchParams.get('text')).toBe('FC Bogny – US Revin (Seniors A)')
    expect(url.searchParams.get('dates')).toBe('20261212T140000Z/20261212T160000Z')
    expect(url.searchParams.get('location')).toBe('Stade Pierre Malicet, 08120 Bogny-sur-Meuse')
    expect(url.searchParams.get('details')).toContain('Rendez-vous : 13 h 45')
  })
})
