import { venueLabel } from './venue'

describe('venueLabel', () => {
  it('évite de répéter le nom du stade contenu dans l’adresse', () => {
    expect(venueLabel('Stade Pierre Malicet', 'Stade Pierre Malicet, 08120 Bogny-sur-Meuse')).toBe(
      'Stade Pierre Malicet, 08120 Bogny-sur-Meuse',
    )
  })
  it('associe nom et adresse quand ils diffèrent', () => {
    expect(venueLabel('Stade Jean Jaurès', '12 rue des Sports, 08500 Revin')).toBe(
      'Stade Jean Jaurès — 12 rue des Sports, 08500 Revin',
    )
  })
  it('se contente de ce qui est connu', () => {
    expect(venueLabel('Stade municipal', null)).toBe('Stade municipal')
    expect(venueLabel(null, '08500 Revin')).toBe('08500 Revin')
    expect(venueLabel(null, null)).toBeNull()
  })
})
