import { DEFAULT_COLORS, colorWarnings, contrast, darkenForContrast, dominantColors, themeVariables } from './color'

describe('contraste des couleurs', () => {
  it('calcule le rapport WCAG', () => {
    expect(contrast('#FFFFFF', '#000000')).toBeCloseTo(21, 0)
    // Le rouge du bouton (#D90000) passe le niveau AA avec du texte blanc, pas le rouge vif du logo
    expect(contrast('#D90000', '#FFFFFF')).toBeGreaterThan(4.5)
    expect(contrast('#FD0100', '#FFFFFF')).toBeLessThan(4.5)
  })

  it('assombrit une couleur juste assez pour le texte blanc', () => {
    const strong = darkenForContrast('#FD0100')
    expect(contrast(strong, '#FFFFFF')).toBeGreaterThanOrEqual(4.5)
    expect(contrast(strong, '#FFFFFF')).toBeLessThan(5.2)
    // Déjà assez foncée : inchangée
    expect(darkenForContrast('#181818')).toBe('#181818')
  })
})

describe('thème du club', () => {
  it('ne surcharge rien avec les couleurs d’origine', () => {
    expect(themeVariables(DEFAULT_COLORS)).toBeNull()
    expect(themeVariables({ primary: '#fd0100', secondary: '#00b7f0', accent: '#181818' })).toBeNull()
  })

  it('dérive des variantes lisibles d’une nouvelle couleur', () => {
    const vars = themeVariables({ primary: '#1E6BFF', secondary: '#FFD400', accent: '#0B1A33' })!
    expect(vars['--club-red']).toBe('#1E6BFF')
    expect(contrast(vars['--club-red-strong']!, '#FFFFFF')).toBeGreaterThanOrEqual(4.5)
    expect(contrast(vars['--club-red-deep']!, '#FFFFFF')).toBeGreaterThanOrEqual(7)
    expect(vars['--club-ink']).toBe('#0B1A33')
  })

  it('signale les couleurs illisibles', () => {
    expect(colorWarnings(DEFAULT_COLORS)).toEqual([])
    const fields = colorWarnings({ primary: '#222222', secondary: '#003366', accent: '#888888' }).map((w) => w.field)
    expect(fields).toEqual(expect.arrayContaining(['secondary', 'accent']))
  })
})

describe('couleurs dominantes d’un logo', () => {
  function image(colors: [number, number, number, number][]): Uint8ClampedArray {
    return new Uint8ClampedArray(colors.flat())
  }

  it('retient les couleurs vives, de la plus présente à la moins présente', () => {
    const red: [number, number, number, number] = [253, 1, 0, 255]
    const sky: [number, number, number, number] = [0, 183, 240, 255]
    const white: [number, number, number, number] = [255, 255, 255, 255]
    const black: [number, number, number, number] = [24, 24, 24, 255]
    const transparent: [number, number, number, number] = [10, 200, 10, 0]
    const pixels = image([...Array(50).fill(red), ...Array(20).fill(sky), ...Array(80).fill(white), ...Array(30).fill(black), ...Array(90).fill(transparent)])
    expect(dominantColors(pixels)).toEqual(['#FD0100', '#00B7F0'])
  })
})
