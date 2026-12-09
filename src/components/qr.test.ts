import { qrPath } from './qr'

describe('QR code', () => {
  it('dessine un symbole carré pour l’adresse de l’app', () => {
    const { size, path } = qrPath('https://florian-gaudin.github.io/fc-bogny/#/installer')
    expect(size).toBeGreaterThanOrEqual(21)
    expect((size - 17) % 4).toBe(0) // tailles officielles : 21, 25, 29…
    expect(path.startsWith('M0 0h1v1h-1z')).toBe(true) // coin du repère en haut à gauche
  })
})
