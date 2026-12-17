import { cardStatus, formatMemberNumber } from './logic'

describe('carte de membre', () => {
  const december = new Date('2026-12-17T12:00:00Z')

  it('est valide pour la saison en cours seulement', () => {
    expect(cardStatus('2026-2027', december)).toBe('valide')
    expect(cardStatus('2025-2026', december)).toBe('a-renouveler')
    expect(cardStatus(null, december)).toBe('a-valider')
  })

  it('est à renouveler dès le 1er juillet', () => {
    expect(cardStatus('2026-2027', new Date('2027-06-30T12:00:00Z'))).toBe('valide')
    expect(cardStatus('2026-2027', new Date('2027-07-01T12:00:00Z'))).toBe('a-renouveler')
  })

  it('affiche le numéro sur 4 chiffres', () => {
    expect(formatMemberNumber(1)).toBe('0001')
    expect(formatMemberNumber(12345)).toBe('12345')
  })
})
