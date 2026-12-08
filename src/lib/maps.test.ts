import { googleMapsUrl, wazeUrl } from './maps'

const address = 'Stade Pierre Malicet, 08120 Bogny-sur-Meuse'

describe('liens de navigation', () => {
  it('encode l’adresse pour Google Maps', () => {
    expect(googleMapsUrl(address)).toBe(
      'https://www.google.com/maps/search/?api=1&query=Stade%20Pierre%20Malicet%2C%2008120%20Bogny-sur-Meuse',
    )
  })

  it('encode l’adresse pour Waze et lance la navigation', () => {
    expect(wazeUrl(address)).toBe(
      'https://waze.com/ul?q=Stade%20Pierre%20Malicet%2C%2008120%20Bogny-sur-Meuse&navigate=yes',
    )
  })
})
