import { calendarFeedUrl, googleSubscribeUrl, outlookSubscribeUrl, webcalUrl } from './subscribe'

const url = 'https://abc.supabase.co'

describe('abonnement au calendrier', () => {
  it('construit l’adresse du flux, avec ou sans équipe', () => {
    expect(calendarFeedUrl(url)).toBe('https://abc.supabase.co/functions/v1/calendar')
    expect(calendarFeedUrl(`${url}/`, 3)).toBe('https://abc.supabase.co/functions/v1/calendar?equipe=3')
  })

  it('donne les liens Apple, Google et Outlook', () => {
    const feed = calendarFeedUrl(url, 3)
    expect(webcalUrl(feed)).toBe('webcal://abc.supabase.co/functions/v1/calendar?equipe=3')
    expect(googleSubscribeUrl(feed)).toBe(
      'https://calendar.google.com/calendar/render?cid=webcal%3A%2F%2Fabc.supabase.co%2Ffunctions%2Fv1%2Fcalendar%3Fequipe%3D3',
    )
    expect(outlookSubscribeUrl(feed, 'FC Bogny')).toContain('addfromweb?url=https%3A%2F%2Fabc.supabase.co')
  })
})
