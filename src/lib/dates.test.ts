import {
  calendarDaysBetween,
  countdownLabel,
  formatMatchDay,
  formatShortDay,
  formatTime,
  parisDateTimeToDate,
  parisOffsetMinutes,
  toParisInputs,
} from './dates'

describe('heure de Paris dans les formulaires', () => {
  it('connaît le décalage hiver / été', () => {
    expect(parisOffsetMinutes(new Date('2026-12-12T14:00:00Z'))).toBe(60)
    expect(parisOffsetMinutes(new Date('2027-07-01T14:00:00Z'))).toBe(120)
  })

  it('convertit une saisie d’hiver et d’été', () => {
    expect(parisDateTimeToDate('2026-12-12', '15:00').toISOString()).toBe('2026-12-12T14:00:00.000Z')
    expect(parisDateTimeToDate('2027-06-05', '15:00').toISOString()).toBe('2027-06-05T13:00:00.000Z')
  })

  it('gère les jours de changement d’heure', () => {
    expect(parisDateTimeToDate('2027-03-28', '15:00').toISOString()).toBe('2027-03-28T13:00:00.000Z')
    expect(parisDateTimeToDate('2026-10-25', '15:00').toISOString()).toBe('2026-10-25T14:00:00.000Z')
  })

  it('fait l’aller-retour avec les champs date et heure', () => {
    expect(toParisInputs(new Date('2027-01-16T17:00:00Z'))).toEqual({ date: '2027-01-16', time: '18:00' })
    expect(toParisInputs(parisDateTimeToDate('2027-04-03', '09:30'))).toEqual({ date: '2027-04-03', time: '09:30' })
  })

  it('refuse une saisie incomplète', () => {
    expect(() => parisDateTimeToDate('', '15:00')).toThrow()
  })

  it('formate une date courte', () => {
    expect(formatShortDay(new Date('2026-12-12T14:00:00Z'))).toBe('sam. 12 déc.')
  })
})

const kickoff = new Date('2026-12-12T15:00:00+01:00') // samedi

describe('formatage des dates', () => {
  it('affiche le jour en français', () => {
    expect(formatMatchDay(kickoff)).toBe('samedi 12 décembre')
  })

  it('affiche l’heure de Paris au format « 15 h 00 »', () => {
    expect(formatTime(kickoff)).toBe('15 h 00')
    expect(formatTime(new Date('2027-07-01T07:05:00Z'))).toBe('09 h 05')
  })
})

describe('calendarDaysBetween', () => {
  it('compte les jours de calendrier, pas les tranches de 24 h', () => {
    expect(calendarDaysBetween(new Date('2026-12-08T22:30:00+01:00'), kickoff)).toBe(4)
  })

  it('utilise l’heure de Paris (23 h 30 UTC = lendemain à Paris)', () => {
    expect(calendarDaysBetween(new Date('2026-12-11T23:30:00Z'), kickoff)).toBe(0)
  })

  it('gère le passage à l’heure d’été', () => {
    expect(calendarDaysBetween(new Date('2027-03-27T12:00:00+01:00'), new Date('2027-03-29T12:00:00+02:00'))).toBe(2)
  })
})

describe('countdownLabel', () => {
  const at = (iso: string) => countdownLabel(kickoff, new Date(iso))

  it('parle en jours à partir de deux jours', () => {
    expect(at('2026-12-08T22:30:00+01:00')).toBe('Dans 4 jours')
    expect(at('2026-12-10T08:00:00+01:00')).toBe('Dans 2 jours')
  })
  it('dit « demain » la veille, même tard le soir', () => {
    expect(at('2026-12-11T23:50:00+01:00')).toBe('Demain à 15 h 00')
    expect(at('2026-12-11T00:10:00+01:00')).toBe('Demain à 15 h 00')
  })
  it('parle en heures le jour même', () => {
    expect(at('2026-12-12T11:55:00+01:00')).toBe('Aujourd’hui · dans 3 h 05')
  })
  it('parle en minutes dans la dernière heure', () => {
    expect(at('2026-12-12T14:20:00+01:00')).toBe('Dans 40 min')
  })
  it('annonce le coup d’envoi imminent', () => {
    expect(at('2026-12-12T14:59:30+01:00')).toBe('Coup d’envoi imminent')
  })
  it('annonce le match commencé', () => {
    expect(at('2026-12-12T15:00:00+01:00')).toBe('C’est parti !')
    expect(at('2026-12-12T15:10:00+01:00')).toBe('C’est parti !')
  })
})
