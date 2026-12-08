import { sampleMatch } from '../../test/fixtures'
import { emptyMatchForm, formToPayload, matchToForm, validateMatchForm } from './matchForm'

const filled = { ...emptyMatchForm('1', 'R1 Grand-Est'), opponent: ' US Revin ', date: '2026-12-12', kickoff: '18:00', meeting: '16:45' }

describe('formulaire de match', () => {
  it('valide un match complet', () => {
    expect(validateMatchForm(filled)).toEqual({})
  })

  it('signale les champs manquants en français', () => {
    expect(validateMatchForm(emptyMatchForm())).toEqual({
      teamId: 'Choisis l’équipe.',
      opponent: 'Indique l’adversaire.',
      date: 'Indique la date.',
    })
  })

  it('refuse un rendez-vous après le coup d’envoi', () => {
    expect(validateMatchForm({ ...filled, meeting: '19:00' }).meeting).toMatch(/avant le coup d’envoi/)
  })

  it('exige le score d’un match joué', () => {
    const errors = validateMatchForm({ ...filled, status: 'joue', scoreFor: '2', scoreAgainst: '' })
    expect(errors).toEqual({ scoreAgainst: 'Score adverse ?' })
  })

  it('laisse la base remplir le stade du club pour un match à domicile', () => {
    const payload = formToPayload(filled)
    expect(payload).toMatchObject({
      team_id: 1,
      opponent: 'US Revin',
      is_home: true,
      kickoff_at: '2026-12-12T17:00:00.000Z',
      meeting_at: '2026-12-12T15:45:00.000Z',
      competition: 'R1 Grand-Est',
      venue_name: null,
      venue_address: null,
      status: 'prevu',
      score_for: null,
      season: '2026-2027',
    })
  })

  it('garde le lieu saisi pour un match à l’extérieur et le score d’un match joué', () => {
    const payload = formToPayload({
      ...filled,
      isHome: false,
      venueName: 'Stade municipal',
      venueAddress: '08500 Revin',
      status: 'joue',
      scoreFor: '3',
      scoreAgainst: '1',
      scorers: 'Martin (2), Dupont',
    })
    expect(payload).toMatchObject({ venue_name: 'Stade municipal', venue_address: '08500 Revin', score_for: 3, score_against: 1, scorers: 'Martin (2), Dupont' })
  })

  it('relit un match existant en heure de Paris', () => {
    const form = matchToForm(sampleMatch, 'Stade Pierre Malicet')
    expect(form).toMatchObject({ teamId: '1', date: '2026-12-12', kickoff: '15:00', meeting: '13:45', customVenue: false, venueName: '' })
    expect(matchToForm({ ...sampleMatch, venue_name: 'Terrain annexe' }, 'Stade Pierre Malicet').customVenue).toBe(true)
  })
})
